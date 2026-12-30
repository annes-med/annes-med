import { Alexandria_300Light } from '@expo-google-fonts/alexandria/300Light';
import { Alexandria_400Regular } from '@expo-google-fonts/alexandria/400Regular';
import { Alexandria_500Medium } from '@expo-google-fonts/alexandria/500Medium';
import { Alexandria_700Bold } from '@expo-google-fonts/alexandria/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { I18nManager, StyleSheet, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMixer } from './audio/use-mixer';
import { Backdrop } from './components/backdrop';
import { Calendar, Bed, Flame, Mosque, Note } from './components/icons';
import { Icon3D } from './components/icon3d';
import { LookContext, LookPicker } from './components/look-picker';
import { Segmented } from './components/segmented';
import { onBar, PaletteContext, surfaceStyle } from './components/surface';
import { Tap } from './components/tap';
import { Txt } from './components/txt';
import { Beast } from './screens/beast';
import { Notes } from './screens/notes';
import { PhoneApps } from './screens/phone-apps';
import { Prayers } from './screens/prayers';
import { Sleep } from './screens/sleep';
import { Today } from './screens/today';
import type { Reminder } from './store/reminder-plan';
import { onRing } from './store/reminders';
import { useBeast } from './store/use-beast';
import { useLink } from './store/use-link';
import { useNotes } from './store/use-notes';
import { usePrayers } from './store/use-prayers';
import { useTasks } from './store/use-tasks';
import { planWidget } from './store/widget-plan';
import { homeWidget } from '../modules/home-widget';
import { COMPARING, useLook } from './store/use-look';
import { isWeb, LOOKS, MAX_WIDTH } from './theme';

if (isWeb) {
  document.documentElement.dir = 'rtl';
  document.documentElement.lang = 'ar';
} else {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
  // `left` and `right` in styles mean the physical sides, as they do on the web
  I18nManager.swapLeftAndRightInRTL(false);
}

const TABS = 66;

export function App() {
  const [loaded, error] = useFonts({ Alexandria_300Light, Alexandria_400Regular, Alexandria_500Medium, Alexandria_700Bold });
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <Shell />
    </SafeAreaProvider>
  );
}

function Shell() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'today' | 'prayers' | 'notes' | 'sleep' | 'beast'>('today');
  const mixer = useMixer();
  const beast = useBeast();

  const [ringing, setRinging] = useState<Reminder | null>(null);
  useEffect(() => onRing(setRinging), []);
  const tasks = useTasks();
  const notes = useNotes();
  const prayers = usePrayers();

  const widget = useMemo(
    () => planWidget(tasks.tasks, tasks.today, beast.started ? beast.days : null, prayers.ahead),
    [tasks.tasks, tasks.today, beast.started, beast.days, prayers.ahead],
  );
  const ready = tasks.ready && beast.ready && prayers.ready;
  useEffect(() => {
    if (ready) homeWidget?.save(JSON.stringify(widget));
  }, [ready, widget]);

  const [apps, setApps] = useState<{ search?: boolean } | null>(null);
  const [record, setRecord] = useState(false);
  const recordTaken = useCallback(() => setRecord(false), []);
  useLink((place) => {
    if (place === 'apps') return setApps({ search: true });
    setApps(null);
    setTab('today');
    if (place === 'voice') setRecord(true);
  });

  const style = useLook();
  const palette = LOOKS[style.look].palette;
  const bar = onBar(palette);
  const bottom = TABS + insets.bottom + 26;

  useEffect(() => {
    if (isWeb) document.body.style.backgroundColor = palette.ground;
  }, [palette]);

  return (
    <PaletteContext.Provider value={palette}>
      <LookContext.Provider value={style}>
      <View style={[styles.outer, { backgroundColor: palette.ground }]}>
        <StatusBar style={palette.dark ? 'light' : 'dark'} />
        <Backdrop />
        <View style={styles.phone}>
          {COMPARING && (
            <View style={{ padding: 10, paddingBottom: 0 }}>
              <LookPicker />
            </View>
          )}
          {tab === 'today' && <Today api={tasks} beast={beast} widget={widget} bottom={bottom} onQuiet={mixer.pause} record={record} onRecord={recordTaken} onApps={() => setApps({})} />}
          {tab === 'prayers' && <Prayers api={prayers} bottom={bottom} />}
          {tab === 'notes' && <Notes api={notes} bottom={bottom} onQuiet={mixer.pause} />}
          {tab === 'sleep' && <Sleep api={mixer} bottom={bottom} />}
          {tab === 'beast' && <Beast api={beast} bottom={bottom} />}
          {apps && <PhoneApps search={apps.search} onClose={() => setApps(null)} />}
          {ringing && (
            <Tap accessibilityLabel={`غلق التنبيه: ${ringing.title}`} style={[surfaceStyle(palette, 'bar', 28), styles.ring, { top: insets.top + 14 }]} onPress={() => setRinging(null)}>
              <Icon3D name="bell" size={36} />
              <View style={{ flex: 1 }} accessibilityLiveRegion="assertive">
                <Txt weight="medium" tint={bar.ink}>{ringing.title}</Txt>
                <Txt size={14} tint={bar.soft}>
                  {ringing.body ?? 'حان وقت المهمة'}
                </Txt>
              </View>
            </Tap>
          )}
          <View style={[styles.dock, { paddingBottom: insets.bottom + 14 }]} pointerEvents="box-none">
            {/* The page fades away under the bar */}
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, { experimental_backgroundImage: palette.fade, ...({ backgroundImage: palette.fade } as object) }]} />
            <Segmented
              role="tab"
              height={TABS}
              kind="bar"
              size={12}
              stacked
              value={tab}
              onChange={setTab}
              options={[
                { id: 'today', name: 'اليوم', icon: (c) => <Calendar size={20} color={c} /> },
                { id: 'prayers', name: 'الصلاة', icon: (c) => <Mosque size={20} color={c} /> },
                { id: 'notes', name: 'ملاحظات', icon: (c) => <Note size={20} color={c} /> },
                { id: 'sleep', name: 'النوم', icon: (c) => <Bed size={20} color={c} /> },
                { id: 'beast', name: 'كن وحشا', icon: (c) => <Flame size={20} color={c} /> },
              ]}
            />
          </View>
        </View>
      </View>
      </LookContext.Provider>
    </PaletteContext.Provider>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: 'center' },
  phone: { flex: 1, width: '100%', maxWidth: MAX_WIDTH },
  ring: { position: 'absolute', left: 18, right: 18, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 14 },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 26 },
});

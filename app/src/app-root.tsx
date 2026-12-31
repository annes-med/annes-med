import { Alexandria_300Light } from '@expo-google-fonts/alexandria/300Light';
import { Alexandria_400Regular } from '@expo-google-fonts/alexandria/400Regular';
import { Alexandria_500Medium } from '@expo-google-fonts/alexandria/500Medium';
import { Alexandria_700Bold } from '@expo-google-fonts/alexandria/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { I18nManager, StyleSheet, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { homeWidget } from '../modules/home-widget';
import { useMixer } from './audio/use-mixer';
import { Backdrop } from './components/backdrop';
import { Dock } from './components/dock';
import { Icon3D, type Icon3DName } from './components/icon3d';
import { LookContext, LookPicker } from './components/look-picker';
import { onBar, PaletteContext, surfaceStyle } from './components/surface';
import { Tap } from './components/tap';
import { TurningPage } from './components/turning-page';
import { Txt } from './components/txt';
import { Beast } from './screens/beast';
import { Lock } from './screens/lock';
import { Notes } from './screens/notes';
import { PhoneApps } from './screens/phone-apps';
import { Prayers } from './screens/prayers';
import { Sleep } from './screens/sleep';
import { Today } from './screens/today';
import type { Reminder } from './store/reminder-plan';
import { onRing } from './store/reminders';
import { useBeast } from './store/use-beast';
import { useLink } from './store/use-link';
import { useLock } from './store/use-lock';
import { COMPARING, useLook } from './store/use-look';
import { useNotes } from './store/use-notes';
import { usePrayers } from './store/use-prayers';
import { useTasks } from './store/use-tasks';
import { planWidget } from './store/widget-plan';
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

type Tab = 'today' | 'prayers' | 'notes' | 'sleep' | 'beast';
const PLACES: { id: Tab; name: string; icon: Icon3DName }[] = [
  { id: 'today', name: 'اليوم', icon: 'calendar' },
  { id: 'prayers', name: 'الصلاة', icon: 'mosque' },
  { id: 'notes', name: 'ملاحظات', icon: 'note' },
  { id: 'sleep', name: 'النوم', icon: 'moon' },
  { id: 'beast', name: 'كن وحشا', icon: 'flame' },
];
const order = (tab: Tab) => PLACES.findIndex((p) => p.id === tab);

function Shell() {
  const insets = useSafeAreaInsets();
  const [{ tab, from }, setPlace] = useState<{ tab: Tab; from: number }>({ tab: 'today', from: 0 });
  // The bar runs from right to left, so the later pages come in from the left
  const go = useCallback((next: Tab) => setPlace((now) => (now.tab === next ? now : { tab: next, from: Math.sign(order(next) - order(now.tab)) })), []);
  const lock = useLock();
  const shut = lock.locked !== false && !COMPARING;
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
    go('today');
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
        {lock.locked && !COMPARING && <Lock api={lock} />}
        <View style={[styles.outer, shut && { opacity: 0 }, { backgroundColor: palette.ground }]}>
          <StatusBar style={palette.dark ? 'light' : 'dark'} />
          <Backdrop />
          <View style={styles.phone}>
            {COMPARING && (
              <View style={{ padding: 10, paddingBottom: 0 }}>
                <LookPicker />
              </View>
            )}
            {/* Nothing is shown before it is known whether the app is locked */}
            <TurningPage key={tab} from={from}>
              {tab === 'today' && (
                <Today
                  api={tasks}
                  beast={beast}
                  lock={lock}
                  widget={widget}
                  prayerClock={prayers.clockOf}
                  bottom={bottom}
                  record={record && !shut}
                  onRecord={recordTaken}
                  onQuiet={mixer.pause}
                  onApps={() => setApps({})}
                  noPrayers={prayers.ready && prayers.wilaya === undefined}
                  onPrayers={() => go('prayers')}
                />
              )}
              {tab === 'prayers' && <Prayers api={prayers} bottom={bottom} />}
              {tab === 'notes' && <Notes api={notes} bottom={bottom} onQuiet={mixer.pause} />}
              {tab === 'sleep' && <Sleep api={mixer} bottom={bottom} />}
              {tab === 'beast' && <Beast api={beast} bottom={bottom} />}
            </TurningPage>
            {apps && <PhoneApps search={apps.search} onClose={() => setApps(null)} />}
            {ringing && (
              <Tap accessibilityLabel={`غلق التنبيه: ${ringing.title}`} style={[surfaceStyle(palette, 'bar', 28), styles.ring, { top: insets.top + 14 }]} onPress={() => setRinging(null)}>
                <Icon3D name="bell" size={36} />
                <View style={{ flex: 1 }} accessibilityLiveRegion="assertive">
                  <Txt weight="medium" tint={bar.ink}>
                    {ringing.title}
                  </Txt>
                  <Txt size={14} tint={bar.soft}>
                    {ringing.body ?? 'حان وقت المهمة'}
                  </Txt>
                </View>
              </Tap>
            )}
            <View style={[styles.dock, { paddingBottom: insets.bottom + 14 }]} pointerEvents="box-none">
              {/* The page fades away under the bar */}
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, { experimental_backgroundImage: palette.fade, ...({ backgroundImage: palette.fade } as object) }]} />
              <Dock height={TABS} value={tab} onChange={go} places={PLACES} />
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

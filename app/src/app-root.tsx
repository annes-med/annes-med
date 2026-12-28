import { Alexandria_300Light } from '@expo-google-fonts/alexandria/300Light';
import { Alexandria_400Regular } from '@expo-google-fonts/alexandria/400Regular';
import { Alexandria_500Medium } from '@expo-google-fonts/alexandria/500Medium';
import { Alexandria_700Bold } from '@expo-google-fonts/alexandria/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { I18nManager, StyleSheet, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMixer } from './audio/use-mixer';
import { Bell, Calendar, Lock, Moon } from './components/icons';
import { Segmented } from './components/segmented';
import { PaletteContext, surfaceStyle } from './components/surface';
import { Tap } from './components/tap';
import { Txt } from './components/txt';
import { Private } from './screens/private';
import { Sleep } from './screens/sleep';
import { Today } from './screens/today';
import type { Reminder } from './store/reminder-plan';
import { onRing } from './store/reminders';
import { usePrivate } from './store/use-private';
import { useTasks } from './store/use-tasks';
import { day, isWeb, MAX_WIDTH, night } from './theme';

if (isWeb) {
  document.documentElement.dir = 'rtl';
  document.documentElement.lang = 'ar';
} else {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
  // `left` and `right` in styles mean the physical sides, as they do on the web
  I18nManager.swapLeftAndRightInRTL(false);
}

const TABS = 58;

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
  const [tab, setTab] = useState<'today' | 'sleep' | 'private'>('today');
  const tasks = useTasks();
  const mixer = useMixer();
  const secret = usePrivate();

  const [ringing, setRinging] = useState<Reminder | null>(null);
  useEffect(() => onRing(setRinging), []);

  const palette = tab === 'sleep' ? night : day;
  const bottom = TABS + insets.bottom + 26;

  useEffect(() => {
    if (isWeb) document.body.style.backgroundColor = palette.ground;
  }, [palette]);

  return (
    <PaletteContext.Provider value={palette}>
      <View style={[styles.outer, { backgroundColor: palette.ground }]}>
        <StatusBar style={tab === 'sleep' ? 'light' : 'dark'} />
        <View style={styles.phone}>
          {tab === 'today' && <Today api={tasks} bottom={bottom} onQuiet={mixer.pause} />}
          {tab === 'sleep' && <Sleep api={mixer} bottom={bottom} />}
          {tab === 'private' && <Private api={secret} bottom={bottom} />}
          {ringing && (
            <Tap accessibilityLabel={`غلق التنبيه: ${ringing.title}`} style={[surfaceStyle(palette, 'raised', 24), styles.ring, { top: insets.top + 14 }]} onPress={() => setRinging(null)}>
              <Bell size={22} color={palette.accent} />
              <View style={{ flex: 1 }} accessibilityLiveRegion="assertive">
                <Txt weight="medium">{ringing.title}</Txt>
                <Txt size={14} tint={palette.soft}>
                  {ringing.body ?? 'حان وقت المهمة'}
                </Txt>
              </View>
            </Tap>
          )}
          <View style={[styles.dock, { paddingBottom: insets.bottom + 14, backgroundColor: palette.ground }]}>
            <Segmented
              role="tab"
              height={TABS}
              size={16}
              value={tab}
              onChange={setTab}
              options={[
                { id: 'today', name: 'اليوم', icon: (c) => <Calendar size={20} color={c} /> },
                { id: 'sleep', name: 'النوم', icon: (c) => <Moon size={20} color={c} fill={mixer.playing ? c : 'none'} /> },
                { id: 'private', name: 'كن وحشا', icon: (c) => <Lock size={19} color={c} /> },
              ]}
            />
          </View>
        </View>
      </View>
    </PaletteContext.Provider>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: 'center' },
  phone: { flex: 1, width: '100%', maxWidth: MAX_WIDTH },
  ring: { position: 'absolute', left: 18, right: 18, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 14 },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, paddingTop: 12 },
});

import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { homeWidget, type PhoneAlerts, type SettingsPage } from '../../modules/home-widget';
import { nearDay, keyOf } from '../store/dates';
import { prayerClock } from '../store/prayer-times';
import type { AlertCheck } from '../store/reminder-plan';
import { checkAlerts, openSettings, takbirChannel, tryAlert } from '../store/reminders';
import type { PrayersApi } from '../store/use-prayers';
import { Bell, Check, Close } from './icons';
import { Sheet } from './sheet';
import { hueStyle, Surface, surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Toggle } from './toggle';
import { Txt } from './txt';

const WAIT = 10;
/** The web preview has no phone to ask. */
const FINE: PhoneAlerts = { silent: false, alarmMuted: false, quiet: false, battery: true, restricted: false, exact: true, brand: '', strict: false };

type Line = { ok: boolean; text: string; fix?: string; onFix?: () => void };

/** Goes through everything that has to be right for a prayer to ring, and rings once to prove it. */
export function AlertCheckSheet({ api, onClose }: { api: PrayersApi; onClose: () => void }) {
  const p = usePalette();
  const { takbir, loud } = api;
  const [plan, setPlan] = useState<AlertCheck | null>(null);
  const [phone, setPhone] = useState<PhoneAlerts>(FINE);
  const [left, setLeft] = useState(0);

  const look = useCallback(() => {
    setPhone(homeWidget?.alerts() ?? FINE);
    checkAlerts(takbir, loud)
      .then(setPlan)
      .catch((error) => console.warn('check', error));
  }, [takbir, loud]);
  // Looked at again on the way back from the settings
  useEffect(() => {
    const soon = setTimeout(look, 300); // after a change has been planned
    const sub = AppState.addEventListener('change', (state) => state === 'active' && look());
    return () => {
      clearTimeout(soon);
      sub.remove();
    };
  }, [look]);
  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  const go = (page: SettingsPage) => () => homeWidget?.settings(page, takbir ? takbirChannel(takbir, loud) : null);
  const heard = loud ? !phone.alarmMuted : !phone.silent && !phone.quiet;
  const lines: Line[] = plan
    ? [
        plan.allowed ? { ok: true, text: 'التنبيهات مسموحة' } : { ok: false, text: 'التنبيهات محبوسة في الهاتف', fix: 'اسمح', onFix: openSettings },
        ...(plan.open ? [] : [{ ok: false, text: 'صوت التكبير مطفي في الإعدادات', fix: 'شعلو', onFix: go('channel') }]),
        plan.planned
          ? { ok: true, text: `التنبيه الجاي ${nearDay(keyOf(plan.next!))} على ${prayerClock(plan.next!)}` }
          : { ok: false, text: 'ما كاين حتى تنبيه مبرمج', fix: 'برمج', onFix: () => (api.planAgain(), setTimeout(look, 3000)) },
        heard
          ? { ok: true, text: loud ? 'يتسمع حتى والهاتف صامت' : 'صوت الهاتف مشعول' }
          : { ok: false, text: loud ? 'صوت المنبه في الهاتف 0' : phone.silent ? 'الهاتف صامت، ولا صوت التنبيهات 0' : '"عدم الإزعاج" مشعول', fix: 'الصوت', onFix: go('sound') },
        ...(phone.exact ? [] : [{ ok: false, text: 'الهاتف ما يسمحش بالمنبه الدقيق', fix: 'اسمح', onFix: go('exact') }]),
        phone.battery && !phone.restricted ? { ok: true, text: 'البطارية ما توقفوش' } : { ok: false, text: 'البطارية تقدر توقف التنبيه', fix: 'اسمح', onFix: go('battery') },
      ]
    : [];

  return (
    <Sheet title="فحص التنبيه" onClose={onClose}>
      <View style={{ gap: 10 }}>
        {lines.map(({ ok, text, fix, onFix }) => (
          <Animated.View key={text} entering={FadeIn.duration(200)}>
            <Surface kind="well" radius={24} style={styles.line}>
              {ok ? <Check size={20} color={p.hues.teal.ink === '#FFFFFF' ? p.accent : p.ink} strokeWidth={2.8} /> : <Close size={20} color={p.accent} strokeWidth={2.8} />}
              <Txt size={15} weight={ok ? 'regular' : 'medium'} style={{ flex: 1 }}>
                {text}
              </Txt>
              {fix && (
                <Tap haptic accessibilityLabel={`${fix}: ${text}`} style={[hueStyle(p, 'key', 19), styles.fix]} onPress={onFix}>
                  <Txt size={14} weight="medium" tint={p.hues.key.ink}>
                    {fix}
                  </Txt>
                </Tap>
              )}
            </Surface>
          </Animated.View>
        ))}
        {phone.strict && (
          <Surface kind="well" radius={24} style={styles.line}>
            <Bell size={20} color={p.accent} />
            <Txt size={15} style={{ flex: 1 }}>
              هواتف {phone.brand} توقف التطبيقات وحدها. شعل "التشغيل التلقائي" لـ يومي.
            </Txt>
            <Tap haptic accessibilityLabel="افتح التشغيل التلقائي" style={[surfaceStyle(p, 'raisedSmall', 19), styles.fix]} onPress={go('autostart')}>
              <Txt size={14} weight="medium" tint={p.accent}>
                افتح
              </Txt>
            </Tap>
          </Surface>
        )}
      </View>

      {takbir && <Toggle label="يتسمع حتى والهاتف صامت" text="يتسمع حتى والهاتف صامت" icon={Bell} on={loud} onChange={api.setLoud} />}

      <Tap
        haptic
        disabled={left > 0}
        style={[left > 0 ? surfaceStyle(p, 'well', 29) : hueStyle(p, 'key', 29), styles.try]}
        onPress={() => {
          setLeft(WAIT);
          tryAlert(takbir, loud, WAIT).catch((error) => console.warn('try', error));
        }}>
        <Txt size={17} weight="medium" tint={left > 0 ? p.ink : p.hues.key.ink}>
          {left > 0 ? `اقفل الشاشة، يرن بعد ${left}` : 'جربو دركا'}
        </Txt>
      </Tap>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 16, paddingVertical: 7 },
  fix: { height: 38, justifyContent: 'center', paddingHorizontal: 18 },
  try: { height: 58, alignItems: 'center', justifyContent: 'center' },
});

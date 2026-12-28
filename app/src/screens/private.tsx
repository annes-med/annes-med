import { useEffect, useState } from 'react';
import { AppState, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { Bell, Check, Lock, Minus, Plus } from '../components/icons';
import { PinPad } from '../components/pin-pad';
import { RoundButton } from '../components/round-button';
import { Surface, surfaceStyle, usePalette } from '../components/surface';
import { Tap } from '../components/tap';
import { Txt } from '../components/txt';
import { fullDate } from '../store/dates';
import { openSettings } from '../store/reminders';
import { daysText, STAGES, type PrivateApi } from '../store/use-private';

const RING = 236;
const STROKE = 9;
const RADIUS = (RING - 34 - STROKE) / 2;
const AROUND = 2 * Math.PI * RADIUS;

const cheer = (days: number) =>
  days === 0 ? 'الوحش يطيح وينوض. ابدا.'
  : days < 3 ? 'الأيام الأولى هي الأصعب. اصمد.'
  : days < 7 ? 'راك ماشي مليح، ما تحبسش.'
  : days < 14 ? 'سمانة وأكثر! الوحش راه يكبر.'
  : days < 30 ? 'راك تحكم في روحك. واصل.'
  : days < 90 ? 'شهر وأكثر، راك وحش!'
  : 'وحش كامل. افتخر بروحك.';

/** Locked again whenever the tab or the app is left: the open state lives only here. */
export function Private({ api, bottom }: { api: PrivateApi; bottom: number }) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => state !== 'active' && setOpen(false));
    return () => sub.remove();
  }, []);

  if (!api.ready) return null;
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 24, paddingBottom: bottom + 20 }} showsVerticalScrollIndicator={false}>
      {open ? <Counter api={api} onLock={() => setOpen(false)} /> : <Gate api={api} onOpen={() => setOpen(true)} />}
    </ScrollView>
  );
}

function Gate({ api, onOpen }: { api: PrivateApi; onOpen: () => void }) {
  const p = usePalette();
  const [first, setFirst] = useState<string | null>(null);
  const [wrong, setWrong] = useState(0);
  const [forgot, setForgot] = useState(false);

  const enter = (pin: string) => {
    if (api.pin) {
      if (pin !== api.pin) {
        setWrong((n) => n + 1);
        return false;
      }
    } else if (first === null) {
      setFirst(pin);
      return true;
    } else if (pin !== first) {
      setFirst(null);
      setWrong(1);
      return false;
    } else api.create(pin);
    onOpen();
    return true;
  };

  const title = api.pin ? (wrong ? 'الرقم غالط، عاود' : 'دخل الرقم السري') : first !== null ? 'عاود نفس الرقم' : wrong ? 'ما تشابهوش، عاود' : 'اختار رقم سري';

  return (
    <View style={styles.gate}>
      <Lock size={30} color={p.accent} />
      <PinPad title={title} onDone={enter} />
      {api.pin && wrong > 0 && !forgot && (
        <Tap style={styles.link} onPress={() => setForgot(true)}>
          <Txt size={15} tint={p.soft}>
            نسيت الرقم
          </Txt>
        </Tap>
      )}
      {forgot && (
        <Confirm
          text="باش تدير رقم جديد، يتمسح العد كامل."
          yes="امسح وعاود"
          onYes={() => {
            api.wipe();
            setForgot(false);
            setWrong(0);
          }}
          onNo={() => setForgot(false)}
        />
      )}
    </View>
  );
}

function Counter({ api, onLock }: { api: PrivateApi; onLock: () => void }) {
  const p = usePalette();
  const [asking, setAsking] = useState(false);
  const { days, goal, past, checked } = api;

  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ gap: 26 }}>
      <View style={styles.head}>
        <Txt size={24} weight="medium" accessibilityRole="header">
          كن وحشا
        </Txt>
        <RoundButton label="اقفل" onPress={onLock}>
          <Lock size={20} color={p.accent} />
        </RoundButton>
      </View>

      <Surface kind="raised" radius={RING / 2} style={styles.ring}>
        <Svg width={RING} height={RING} style={StyleSheet.absoluteFill}>
          <Circle cx={RING / 2} cy={RING / 2} r={RADIUS} stroke={p.faint} strokeOpacity={0.3} strokeWidth={STROKE} fill="none" />
          {days + checked.length > 0 && (
            <Circle
              cx={RING / 2}
              cy={RING / 2}
              r={RADIUS}
              stroke={p.accent}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={[AROUND * ((days + checked.length / STAGES.length) / goal), AROUND]}
              transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
              fill="none"
            />
          )}
        </Svg>
        <Txt size={days > 999 ? 52 : 70} weight="light" maxFontSizeMultiplier={1} style={{ lineHeight: 86 }}>
          {days}
        </Txt>
        <Txt tint={p.soft}>{days >= 3 && days <= 10 ? 'أيام' : 'يوم'}</Txt>
      </Surface>

      <View style={{ alignItems: 'center', gap: 4, paddingHorizontal: 24 }}>
        <Txt weight="medium" style={{ textAlign: 'center' }}>
          {checked.length === STAGES.length ? 'كملت نهار اليوم كامل، راك وحش!' : cheer(days)}
        </Txt>
        <Txt size={15} tint={p.soft}>{`باقي ${daysText(goal - days)} وتوصل لـ ${goal}`}</Txt>
      </View>

      <View style={styles.pair}>
        {STAGES.map(({ name, from }, i) => {
          const done = checked.includes(i);
          const early = api.hour < from;
          return (
            <Tap
              key={name}
              haptic
              accessibilityRole="checkbox"
              accessibilityLabel={name}
              aria-checked={done}
              disabled={early}
              style={[surfaceStyle(p, done ? 'well' : 'raisedSmall', 24), styles.stage]}
              onPress={() => api.toggleStage(i)}>
              <Surface kind={done ? 'raisedSmall' : 'well'} radius={16} style={styles.tick}>
                {done && <Check size={19} color={p.accent} strokeWidth={3} />}
              </Surface>
              <Txt weight={done ? 'medium' : 'regular'} tint={early ? p.faint : p.ink}>
                {name}
              </Txt>
              <Txt size={13} tint={early ? p.faint : p.soft}>
                {early ? `من ${from}:00` : done ? 'فاتت' : 'كوشيها'}
              </Txt>
            </Tap>
          );
        })}
      </View>

      <Tap haptic accessibilityRole="switch" aria-checked={api.remind} accessibilityLabel="نبهني في كل مرحلة" style={styles.remind} onPress={api.blocked ? openSettings : api.toggleRemind}>
        <Bell size={20} color={api.remind && !api.blocked ? p.accent : p.soft} />
        <Txt size={15} tint={p.soft} style={{ flex: 1 }}>
          {api.blocked ? 'التنبيهات محبوسة. اضغط وشعلها من الإعدادات.' : api.remind ? `نبهني على ${STAGES.map((s) => s.ring).join('، ')}` : 'بلا تنبيهات، اضغط باش تشعلها'}
        </Txt>
      </Tap>

      <View style={styles.pair}>
        <Stat name="أحسن مدة" value={daysText(api.best)} />
        <Stat name="بديت من جديد" value={past.length === 0 ? 'ولا مرة' : past.length === 1 ? 'مرة' : past.length === 2 ? 'مرتين' : `${past.length} مرات`} />
      </View>

      <View style={styles.start}>
        <View style={{ flex: 1 }}>
          <Txt size={14} tint={p.soft}>
            بديت نهار
          </Txt>
          <Txt>{fullDate(api.start)}</Txt>
        </View>
        <RoundButton label="البداية بعد بيوم" disabled={!api.canGoLater} onPress={() => api.move(1)}>
          <Plus size={20} color={api.canGoLater ? p.accent : p.faint} />
        </RoundButton>
        <RoundButton label="البداية قبل بيوم" disabled={!api.canGoEarlier} onPress={() => api.move(-1)}>
          <Minus size={20} color={api.canGoEarlier ? p.accent : p.faint} />
        </RoundButton>
      </View>

      {asking ? (
        <Confirm
          text={`العد يرجع لـ 0. ${daysText(days)} تبقى مسجلة في اللي فات.`}
          yes="ابدا من جديد"
          onYes={() => {
            api.restart();
            setAsking(false);
          }}
          onNo={() => setAsking(false)}
        />
      ) : (
        <Tap haptic disabled={days === 0} style={[surfaceStyle(p, 'raisedSmall', 27), styles.button, { marginHorizontal: 24 }]} onPress={() => setAsking(true)}>
          <Txt weight="medium" tint={days === 0 ? p.faint : p.accent}>
            نبدا من جديد
          </Txt>
        </Tap>
      )}

      {past.length > 0 && (
        <View style={{ paddingHorizontal: 28, gap: 12 }}>
          <Txt weight="medium">اللي فات</Txt>
          {past
            .slice(-10)
            .reverse()
            .map((r, i) => (
              <View key={`${r.end}-${i}`} style={styles.past}>
                <Txt size={15} tint={p.soft}>
                  حتى {fullDate(r.end)}
                </Txt>
                <Txt size={15}>{daysText(api.lengthOf(r.start, r.end))}</Txt>
              </View>
            ))}
        </View>
      )}
    </Animated.View>
  );
}

function Stat({ name, value }: { name: string; value: string }) {
  const p = usePalette();
  return (
    <Surface kind="well" radius={22} style={styles.stat}>
      <Txt size={14} tint={p.soft}>
        {name}
      </Txt>
      <Txt size={19} weight="medium">
        {value}
      </Txt>
    </Surface>
  );
}

function Confirm({ text, yes, onYes, onNo }: { text: string; yes: string; onYes: () => void; onNo: () => void }) {
  const p = usePalette();
  return (
    <View style={{ paddingHorizontal: 24, gap: 14, alignSelf: 'stretch' }}>
      <Txt size={15} style={{ textAlign: 'center' }}>
        {text}
      </Txt>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Tap haptic style={[surfaceStyle(p, 'raisedSmall', 27), styles.button, { flex: 1 }]} onPress={onYes}>
          <Txt weight="medium" tint={p.accent}>
            {yes}
          </Txt>
        </Tap>
        <Tap style={[surfaceStyle(p, 'raisedSmall', 27), styles.button, { flex: 1 }]} onPress={onNo}>
          <Txt>لا، خليه</Txt>
        </Tap>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gate: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22 },
  link: { minHeight: 44, paddingHorizontal: 20, justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 28 },
  ring: { width: RING, height: RING, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  pair: { flexDirection: 'row', gap: 14, paddingHorizontal: 24 },
  stat: { flex: 1, paddingHorizontal: 18, paddingVertical: 14, gap: 4 },
  stage: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 14 },
  tick: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  remind: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 28, marginVertical: -8 },
  start: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 28 },
  button: { height: 54, alignItems: 'center', justifyContent: 'center' },
  past: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
});

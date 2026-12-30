import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { HardMoment } from '../components/hard-moment';
import { Icon3D, type Icon3DName } from '../components/icon3d';
import { Bell, Check, Minus, Plus, Write } from '../components/icons';
import { RoundButton } from '../components/round-button';
import { hueStyle, Surface, surfaceStyle, usePalette } from '../components/surface';
import { Tap } from '../components/tap';
import { Txt } from '../components/txt';
import { fullDate } from '../store/dates';
import { openSettings } from '../store/reminders';
import { font, type Hue } from '../theme';
import { daysText, STAGES, type BeastApi } from '../store/use-beast';

const STAGE_LOOK: [Icon3DName, Hue][] = [
  ['morning', 'gold'],
  ['evening', 'red'],
  ['night', 'blue'],
];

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

export function Beast({ api, bottom }: { api: BeastApi; bottom: number }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  if (!api.ready) return null;
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 24, paddingBottom: bottom + 20 }} showsVerticalScrollIndicator={false}>
      {api.started ? (
        <Counter api={api} />
      ) : (
        <View style={styles.intro}>
          <Icon3D name="flame" size={96} />
          <Txt size={24} weight="medium" accessibilityRole="header">
            كن وحشا
          </Txt>
          <Txt tint={p.soft} style={{ textAlign: 'center' }}>
            90 يوم، وكل يوم 3 مراحل تكوشيها.
          </Txt>
          <Tap haptic style={[hueStyle(p, 'key', 27), styles.button, { alignSelf: 'stretch' }]} onPress={api.begin}>
            <Txt size={17} weight="medium" tint={p.hues.key.ink}>
              ابدا اليوم
            </Txt>
          </Tap>
        </View>
      )}
    </ScrollView>
  );
}

function Counter({ api }: { api: BeastApi }) {
  const p = usePalette();
  const [asking, setAsking] = useState(false);
  const [hard, setHard] = useState(false);
  const { days, goal, past, checked } = api;

  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ gap: 26 }}>
      <View style={styles.head}>
        <Txt size={24} weight="medium" accessibilityRole="header">
          كن وحشا
        </Txt>
        <Icon3D name="flame" size={42} />
      </View>

      <Surface kind="raised" radius={RING / 2} style={styles.ring}>
        <Svg width={RING} height={RING} style={StyleSheet.absoluteFill}>
          <Circle cx={RING / 2} cy={RING / 2} r={RADIUS} stroke={p.faint} strokeOpacity={0.3} strokeWidth={STROKE} fill="none" />
          {days + checked.length > 0 && (
            <Circle
              cx={RING / 2}
              cy={RING / 2}
              r={RADIUS}
              stroke={p.flat ? p.fill : '#FF9A3D'}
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

      <View style={{ paddingHorizontal: 24, gap: 12 }}>
        <Tap haptic style={[hueStyle(p, 'red', 32), styles.hard]} onPress={() => setHard(true)}>
          <Icon3D name="shield" size={34} />
          <Txt size={18} weight="medium" tint={p.hues.red.ink}>
            راني ضعيف دركا
          </Txt>
        </Tap>
        <Words api={api} />
      </View>
      {hard && <HardMoment words={api.words} wins={api.wins} onWin={api.win} onClose={() => setHard(false)} />}

      <View style={styles.pair}>
        {STAGES.map(({ name, from }, i) => {
          const done = checked.includes(i);
          const early = api.hour < from;
          const [icon, hue] = STAGE_LOOK[i];
          return (
            <Tap
              key={name}
              haptic
              accessibilityRole="checkbox"
              accessibilityLabel={name}
              aria-checked={done}
              disabled={early}
              style={[done ? hueStyle(p, hue, 28) : surfaceStyle(p, 'raised', 28), styles.stage]}
              onPress={() => api.toggleStage(i)}>
              <Icon3D name={done ? 'done' : icon} size={44} dim={early} />
              <Txt weight={done ? 'medium' : 'regular'} tint={early ? p.faint : done ? p.hues[hue].ink : p.ink}>
                {name}
              </Txt>
              <Txt size={13} tint={early ? p.faint : done ? p.hues[hue].ink : p.soft}>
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

      <DaysMap api={api} />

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

/** The sentence the user leaves for their hard moments. */
function Words({ api }: { api: BeastApi }) {
  const p = usePalette();
  const [draft, setDraft] = useState<string | null>(null);
  if (draft === null) {
    return (
      <Tap accessibilityLabel={`بدل جملتك: ${api.words}`} style={styles.words} onPress={() => setDraft(api.words)}>
        <Txt size={15} tint={p.soft} style={{ flexShrink: 1, textAlign: 'center' }}>
          {api.words}
        </Txt>
        <Write size={16} color={p.accent} />
      </Tap>
    );
  }
  const done = () => {
    api.setWords(draft);
    setDraft(null);
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Surface kind="well" radius={18} style={{ flex: 1 }}>
        <TextInput
          autoFocus
          selectTextOnFocus
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={done}
          returnKeyType="done"
          maxLength={140}
          placeholder="جملة تقولها لروحك"
          placeholderTextColor={p.soft}
          accessibilityLabel="جملتك"
          style={[styles.input, { color: p.ink }]}
        />
      </Surface>
      <RoundButton label="احفظ الجملة" onPress={done}>
        <Check size={20} color={p.accent} strokeWidth={2.6} />
      </RoundButton>
    </View>
  );
}

/** Ninety squares, one for each day. */
function DaysMap({ api }: { api: BeastApi }) {
  const p = usePalette();
  const full = api.map.filter((n) => n === STAGES.length).length;
  const today = api.days - api.mapFrom + 1;
  return (
    <View style={{ paddingHorizontal: 24, gap: 12 }}>
      <View style={styles.past}>
        <Txt weight="medium">{api.mapFrom === 1 ? 'خريطة 90 يوم' : `من ${api.mapFrom} لـ ${api.mapFrom + 89}`}</Txt>
        <Txt size={15} tint={p.soft}>
          {full === 0 ? 'كمل 3 مراحل ويتلون' : `كملت ${daysText(full)}`}
        </Txt>
      </View>
      <Surface kind="well" radius={24} style={styles.map}>
        <View accessible accessibilityRole="image" accessibilityLabel={`كملت ${full} من ${api.map.length} يوم`} style={{ gap: 6 }}>
          {Array.from({ length: 9 }, (_, row) => (
            <View key={row} style={{ flexDirection: 'row', gap: 6 }}>
              {api.map.slice(row * 10, row * 10 + 10).map((n, i) => (
                <View key={i} style={[styles.square, { borderColor: row * 10 + i === today ? p.accent : 'transparent' }]}>
                  <View style={{ ...StyleSheet.absoluteFill, borderRadius: 5, backgroundColor: n ? (p.flat ? p.fill : '#FF9A3D') : p.faint, opacity: n ? n / STAGES.length : n === 0 ? 0.5 : 0.22 }} />
                </View>
              ))}
            </View>
          ))}
        </View>
      </Surface>
    </View>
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
  intro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, paddingHorizontal: 40 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 28 },
  ring: { width: RING, height: RING, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  pair: { flexDirection: 'row', gap: 14, paddingHorizontal: 24 },
  hard: { height: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  words: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 44, paddingHorizontal: 8 },
  input: { width: '100%', height: 50, paddingHorizontal: 16, fontFamily: font.regular, fontSize: 15, textAlign: 'right', ...({ outlineStyle: 'none' } as object) },
  map: { padding: 14 },
  square: { flex: 1, aspectRatio: 1, borderRadius: 7, borderWidth: 2, padding: 1 },
  stat: { flex: 1, paddingHorizontal: 18, paddingVertical: 14, gap: 4 },
  stage: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 14 },
  remind: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 28, marginVertical: -8 },
  start: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 28 },
  button: { height: 54, alignItems: 'center', justifyContent: 'center' },
  past: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
});

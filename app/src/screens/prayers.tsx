import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { playTakbir, stopTakbir } from '../audio/takbir-player';
import { TAKBIRS, type Takbir } from '../audio/takbirs';
import { AlertCheckSheet } from '../components/alert-check';
import { Icon3D, type Icon3DName } from '../components/icon3d';
import { Bell, BellOff, Left, Pin, Play } from '../components/icons';
import { Sheet } from '../components/sheet';
import { hueStyle, onHue, Surface, surfaceStyle, usePalette } from '../components/surface';
import { Toggle } from '../components/toggle';
import { Tap } from '../components/tap';
import { Txt } from '../components/txt';
import { fullDate, todayKey } from '../store/dates';
import { prayerClock, untilText, type PrayerId } from '../store/prayer-times';
import { openSettings } from '../store/reminders';
import type { PrayersApi } from '../store/use-prayers';
import { WILAYAS } from '../store/wilayas';
import { font } from '../theme';

const LOOK: Record<PrayerId, Icon3DName> = { fajr: 'moon', sunrise: 'morning', dhuhr: 'sun', asr: 'afternoon', maghrib: 'evening', isha: 'night' };

export function Prayers({ api, bottom }: { api: PrayersApi; bottom: number }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const [choosing, setChoosing] = useState(false);
  const [checking, setChecking] = useState(false);
  if (!api.ready) return null;
  const { next, now } = api;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 24, paddingBottom: bottom + 20 }} showsVerticalScrollIndicator={false}>
        {!next ? (
          <View style={styles.intro}>
            <Icon3D name="mosque" size={110} />
            <Txt size={24} weight="medium" accessibilityRole="header">
              أوقات الصلاة
            </Txt>
            <Txt tint={p.soft} style={{ textAlign: 'center' }}>
              اختار ولايتك مرة وحدة، والأوقات تتحسب في الهاتف حتى بلا أنترنت.
            </Txt>
            <Tap haptic style={[hueStyle(p, 'key', 27), styles.button]} onPress={() => setChoosing(true)}>
              <Txt size={17} weight="medium" tint={p.hues.key.ink}>
                اختار الولاية
              </Txt>
            </Tap>
          </View>
        ) : (
          <View style={{ gap: 22, paddingHorizontal: 18 }}>
            <View style={styles.head}>
              <View>
                <Txt size={24} weight="medium" accessibilityRole="header">
                  الصلاة
                </Txt>
                <Txt size={14} tint={p.soft}>
                  {fullDate(todayKey())}
                </Txt>
              </View>
              <Tap accessibilityLabel={`الولاية: ${api.place}. بدلها`} style={[surfaceStyle(p, 'raisedSmall', 23), styles.place]} onPress={() => setChoosing(true)}>
                <Pin size={17} color={p.accent} />
                <Txt size={15} weight="medium">
                  {api.place}
                </Txt>
              </Tap>
            </View>

            <Surface kind="raised" radius={34} style={styles.next}>
              <View style={{ flex: 1 }}>
                <Txt tint={p.soft}>الصلاة الجاية</Txt>
                <Txt size={34} weight="bold">
                  {next.name}
                </Txt>
                <Txt tint={p.accent}>{untilText(next.at, now)}</Txt>
              </View>
              <View style={{ alignItems: 'center' }}>
                <Icon3D name="mosque" size={74} />
                <Txt size={26} weight="medium" maxFontSizeMultiplier={1}>
                  {prayerClock(next.at)}
                </Txt>
              </View>
            </Surface>

            <View style={{ gap: 14 }}>
              {api.list.map(({ id, name, at }) => {
                const on = at.getTime() === next.at.getTime();
                const past = at <= now;
                const q = on ? onHue(p, 'key') : p;
                const quiet = api.muted.includes(id);
                const Icon = quiet ? BellOff : Bell;
                return (
                  <View key={id} style={[on ? hueStyle(p, 'key', 31) : surfaceStyle(p, past ? 'well' : 'raised', 31), styles.row]}>
                    <Icon3D name={LOOK[id]} size={38} />
                    <Txt size={18} weight="medium" tint={past ? p.soft : q.ink} style={{ flex: 1 }}>
                      {name}
                    </Txt>
                    <Txt size={20} weight="medium" tint={past ? p.soft : q.ink}>
                      {prayerClock(at)}
                    </Txt>
                    {id === 'sunrise' ? (
                      <View style={styles.bell} />
                    ) : (
                      <Tap haptic accessibilityRole="switch" aria-checked={!quiet} accessibilityLabel={`نبهني لـ ${name}`} style={styles.bell} onPress={() => api.toggle(id)}>
                        <Icon size={20} color={quiet ? q.faint : q.accent} />
                      </Tap>
                    )}
                  </View>
                );
              })}
            </View>

            <TakbirChoice api={api} />

            <Tap style={[surfaceStyle(p, 'raised', 30), styles.check]} onPress={() => setChecking(true)}>
              <Icon3D name="bell" size={36} />
              <View style={{ flex: 1 }}>
                <Txt weight="medium">ما سمعتش التنبيه؟</Txt>
                <Txt size={14} tint={p.soft}>
                  افحصو وجربو في 10 ثواني
                </Txt>
              </View>
              <Left size={20} color={p.soft} />
            </Tap>

            {api.blocked && (
              <Tap style={styles.blocked} onPress={openSettings}>
                <Txt size={15} tint={p.accent}>
                  التنبيهات محبوسة في الهاتف. اضغط هنا وشعلها من الإعدادات.
                </Txt>
              </Tap>
            )}
            <Txt size={13} tint={p.soft} style={{ textAlign: 'center', paddingHorizontal: 12 }}>
              محسوبة لمدينة {api.place}. إذا اختلفت مع مسجد حومتك بدقايق، اتبع المسجد.
            </Txt>
          </View>
        )}
      </ScrollView>
      {checking && <AlertCheckSheet api={api} onClose={() => setChecking(false)} />}
      {choosing && (
        <Places
          chosen={api.wilaya}
          onClose={() => setChoosing(false)}
          onChoose={(i) => {
            api.choose(i);
            setChoosing(false);
          }}
        />
      )}
    </View>
  );
}

/** The voice that is heard two minutes before each adhan. Choosing one plays it. */
function TakbirChoice({ api }: { api: PrayersApi }) {
  const p = usePalette();
  const [last, setLast] = useState<Takbir>(api.takbir ?? 'saba');
  useEffect(() => stopTakbir, []);
  return (
    <Surface kind="raised" radius={30} style={styles.takbir}>
      <Toggle
        label="تكبير قبل الأذان بدقيقتين"
        text="«الله أكبر، الله أكبر» قبل الأذان بدقيقتين"
        icon={api.takbir ? Bell : BellOff}
        on={!!api.takbir}
        onChange={(on) => {
          stopTakbir();
          api.setTakbir(on ? last : null);
        }}
      />
      {api.takbir && (
        <View style={styles.voices} accessibilityRole="radiogroup" accessibilityLabel="صوت التكبير">
          {(Object.keys(TAKBIRS) as Takbir[]).map((id) => {
            const on = id === api.takbir;
            const ink = on ? p.hues.key.ink : p.ink;
            return (
              <Tap
                key={id}
                haptic
                accessibilityRole="radio"
                aria-checked={on}
                accessibilityLabel={TAKBIRS[id].name}
                style={[on ? hueStyle(p, 'key', 24) : surfaceStyle(p, 'well', 24), styles.voice]}
                onPress={() => {
                  setLast(id);
                  api.setTakbir(id);
                  playTakbir(id);
                }}>
                <Play size={13} color={ink} fill={ink} />
                <Txt size={14} weight={on ? 'medium' : 'regular'} tint={ink} numberOfLines={1}>
                  {TAKBIRS[id].name}
                </Txt>
              </Tap>
            );
          })}
        </View>
      )}
    </Surface>
  );
}

/** So that "الجزائر" is found with or without its hamza. */
const plain = (text: string) => text.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ئ/g, 'ي').trim();

function Places({ chosen, onChoose, onClose }: { chosen?: number; onChoose: (i: number) => void; onClose: () => void }) {
  const p = usePalette();
  const [text, setText] = useState('');
  const found = WILAYAS.map(([name], i) => ({ name, i })).filter(({ name, i }) => plain(name).includes(plain(text)) || String(i + 1) === text.trim());
  return (
    <Sheet title="اختار الولاية" onClose={onClose}>
      <Surface kind="well" radius={18}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="اسم الولاية ولا رقمها"
          placeholderTextColor={p.soft}
          accessibilityLabel="دور على الولاية"
          style={[styles.input, { color: p.ink }]}
        />
      </Surface>
      <ScrollView style={{ height: 380 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
        {found.map(({ name, i }) => (
          <Tap key={i} haptic aria-selected={chosen === i} style={[chosen === i ? hueStyle(p, 'key', 25) : surfaceStyle(p, 'well', 25), styles.option]} onPress={() => onChoose(i)}>
            <Txt tint={chosen === i ? p.hues.key.ink : p.soft} style={{ width: 28 }}>
              {i + 1}
            </Txt>
            <Txt tint={chosen === i ? p.hues.key.ink : p.ink}>{name}</Txt>
          </Tap>
        ))}
        {found.length === 0 && (
          <Txt tint={p.soft} style={{ textAlign: 'center', paddingTop: 20 }}>
            ما كاينش ولاية بهذا الاسم.
          </Txt>
        )}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  intro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, paddingHorizontal: 40 },
  button: { height: 54, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, paddingHorizontal: 18 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62, paddingLeft: 10, paddingRight: 16 },
  bell: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  check: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, paddingHorizontal: 18 },
  takbir: { paddingHorizontal: 18, paddingVertical: 12, gap: 10 },
  voices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 6 },
  voice: { flexBasis: '46%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, paddingHorizontal: 10 },
  blocked: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, paddingHorizontal: 18 },
  input: { width: '100%', height: 52, paddingHorizontal: 18, fontFamily: font.regular, fontSize: 16, textAlign: 'right', ...({ outlineStyle: 'none' } as object) },
});

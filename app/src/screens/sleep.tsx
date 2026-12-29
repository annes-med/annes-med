import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PRESETS, SOUNDS, type Mix, type SoundId } from '../audio/sounds';
import type { MixerApi } from '../audio/use-mixer';
import { Minus, Pause, Play, Plus } from '../components/icons';
import { Icon3D, type Icon3DName } from '../components/icon3d';
import { NightScene } from '../components/night-scene';
import { RoundButton } from '../components/round-button';
import { Segmented } from '../components/segmented';
import { Slider } from '../components/slider';
import { hueStyle, Surface, surfaceStyle, usePalette } from '../components/surface';
import { Tap } from '../components/tap';
import { Txt } from '../components/txt';
import type { Hue } from '../theme';

const SCENE = 210;
const NOTHING: Mix = {};
const TIMES = [15, 30, 45, 60, 90, 0].map((m) => ({ id: m, name: m ? String(m) : '∞', label: m ? `${m} دقيقة` : 'بلا توقف' }));

const LOOK: Record<SoundId, [Icon3DName, Hue]> = {
  rain: ['rain', 'blue'],
  wind: ['wind', 'violet'],
  sea: ['sea', 'blue'],
  thunder: ['thunder', 'violet'],
  river: ['river', 'teal'],
  fire: ['flame', 'red'],
  crickets: ['cricket', 'teal'],
  fan: ['fan', 'blue'],
  brown: ['deep', 'pink'],
};

const STEP = 5;
const LONGEST = 600;

const same = (a: Mix, b: Mix) => {
  const ids = Object.keys(b);
  return ids.length === Object.keys(a).length && ids.every((id) => id in a);
};

const duration = (m: number) => {
  if (m === 0) return 'بلا توقف';
  if (m < 60) return `${m} دقيقة`;
  const rest = m % 60;
  const hours = Math.floor(m / 60);
  const name = hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتين' : `${hours} سوايع`;
  return rest ? `${name} و ${rest} د` : name;
};

export function Sleep({ api, bottom }: { api: MixerApi; bottom: number }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { mix, playing } = api;
  const active = SOUNDS.filter((s) => s.id in mix);

  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: bottom + 28 }} showsVerticalScrollIndicator={false}>
      <Surface kind="raised" radius={34} style={styles.card}>
        <View style={styles.scene}>
          <NightScene height={SCENE} mix={playing ? mix : NOTHING} />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 24, boxShadow: p.well }]} />
        </View>
        <View style={styles.now}>
          <View style={{ flex: 1 }}>
            <Txt size={21} weight="medium" accessibilityRole="header" numberOfLines={1}>
              {active.length ? active.map((s) => s.name).join(' و ') : 'أصوات النوم'}
            </Txt>
            <Txt size={15} tint={p.soft}>
              {!active.length ? 'اختار صوت، ولا اخلط بزاف' : !playing ? 'موقّف' : api.minutesLeft ? `يسكت بعد ${duration(api.minutesLeft)}` : 'بلا توقف'}
            </Txt>
          </View>
          <RoundButton size={60} disabled={!active.length} label={playing ? 'توقيف' : 'تشغيل'} onPress={playing ? api.pause : api.play}>
            {playing ? (
              <Pause size={23} color={p.accent} fill={p.accent} />
            ) : (
              <Play size={23} color={active.length ? p.accent : p.faint} fill={active.length ? p.accent : p.faint} />
            )}
          </RoundButton>
        </View>
      </Surface>

      <View style={styles.body}>
        <View style={styles.grid}>
          {SOUNDS.map(({ id, name }) => {
            const [icon, hue] = LOOK[id];
            const on = id in mix;
            return (
              <Tap
                key={id}
                haptic
                accessibilityRole="switch"
                accessibilityLabel={name}
                aria-checked={on}
                style={[on ? hueStyle(hue, 28) : surfaceStyle(p, 'raised', 28), styles.tile]}
                onPress={() => api.toggleSound(id)}>
                <Icon3D name={icon} size={42} dim={!on} />
                <Txt size={14} tint={on ? p.ink : p.soft} numberOfLines={1}>
                  {name}
                </Txt>
              </Tap>
            );
          })}
        </View>

        {active.length > 0 && (
          <Animated.View layout={LinearTransition.duration(220)}>
            <Heading>قوة كل صوت</Heading>
            {active.map(({ id, name }) => (
              <Animated.View key={id} entering={FadeIn} exiting={FadeOut.duration(120)} style={styles.level}>
                <Txt size={15} style={{ width: 104 }}>
                  {name}
                </Txt>
                <Slider label={`قوة ${name}`} value={mix[id]!} onChange={(v) => api.setVolume(id, v)} />
              </Animated.View>
            ))}
          </Animated.View>
        )}

        <View>
          <Heading>يسكت وحدو بعد</Heading>
          <View style={styles.stepper}>
            <RoundButton size={54} label="زيد 5 دقايق" disabled={api.minutes >= LONGEST} onPress={() => api.chooseMinutes(api.minutes + STEP)}>
              <Plus size={22} color={p.accent} />
            </RoundButton>
            <Txt size={26} weight="medium" accessibilityLiveRegion="polite" style={styles.minutes}>
              {duration(api.minutes)}
            </Txt>
            <RoundButton size={54} label="نقص 5 دقايق" disabled={api.minutes <= STEP} onPress={() => api.chooseMinutes(api.minutes - STEP)}>
              <Minus size={22} color={api.minutes <= STEP ? p.faint : p.accent} />
            </RoundButton>
          </View>
          <Segmented height={50} options={TIMES} value={api.minutes} onChange={api.chooseMinutes} />
        </View>

        <View>
          <Heading>خلطات واجدة</Heading>
          <View style={styles.grid}>
            {PRESETS.map((preset) => {
              const on = same(mix, preset.mix);
              return (
                <Tap
                  key={preset.name}
                  haptic
                  aria-pressed={on}
                  style={[on ? hueStyle('violet', 27) : surfaceStyle(p, 'raisedSmall', 27), styles.preset]}
                  onPress={() => api.applyPreset(preset.mix)}>
                  <Txt size={15} tint={p.ink}>
                    {preset.name}
                  </Txt>
                </Tap>
              );
            })}
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const Heading = ({ children }: { children: string }) => (
  <Txt size={17} weight="medium" accessibilityRole="header" style={{ marginBottom: 12 }}>
    {children}
  </Txt>
);

const styles = StyleSheet.create({
  card: { marginHorizontal: 18, padding: 14, gap: 12 },
  scene: { height: SCENE, borderRadius: 24, overflow: 'hidden' },
  now: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 8, paddingBottom: 6 },
  body: { paddingHorizontal: 22, paddingTop: 28, gap: 30 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16 },
  tile: { width: '30%', height: 104, alignItems: 'center', justifyContent: 'center', gap: 6 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  minutes: { flex: 1, textAlign: 'center' },
  level: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 50 },
  preset: { width: '47.5%', height: 54, alignItems: 'center', justifyContent: 'center' },
});

import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PRESETS, SOUNDS, type Mix, type SoundId } from '../audio/sounds';
import type { MixerApi } from '../audio/use-mixer';
import { clock } from '../audio/voice-types';
import { Minus, Pause, Play, Plus, Timer as TimerIcon } from '../components/icons';
import { Icon3D, type Icon3DName } from '../components/icon3d';
import { Lens } from '../components/lens';
import { MorphButton } from '../components/morph-button';
import { NightScene } from '../components/night-scene';
import { Rolling } from '../components/rolling';
import { RoundButton } from '../components/round-button';
import { Segmented } from '../components/segmented';
import { Slider } from '../components/slider';
import { hueStyle, Surface, surfaceStyle, usePalette } from '../components/surface';
import { Tap } from '../components/tap';
import { Wave } from '../components/wave';
import { Txt } from '../components/txt';
import type { Hue } from '../theme';

const SCENE = 210;
const NOTHING: Mix = {};
const TIMES = [15, 30, 45, 60, 90].map((m) => ({ id: m, name: String(m), label: `${m} دقيقة` }));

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
  if (m < 60) return `${m} دقيقة`;
  const rest = m % 60;
  const hours = Math.floor(m / 60);
  const name = hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتين' : `${hours} سوايع`;
  return rest ? `${name} و ${rest} د` : name;
};

const countdown = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  return hours ? `${hours}:${clock(seconds % 3600).padStart(5, '0')}` : clock(seconds);
};

export function Sleep({ api, bottom }: { api: MixerApi; bottom: number }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { mix, playing } = api;
  const [wide, setWide] = useState(0);
  const scene = <NightScene height={SCENE} mix={playing ? mix : NOTHING} />;
  const active = SOUNDS.filter((s) => s.id in mix);

  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: bottom + 28 }} showsVerticalScrollIndicator={false}>
      <Surface kind="raised" radius={34} style={styles.card}>
        <View style={styles.scene} onLayout={(e) => setWide(e.nativeEvent.layout.width)}>
          {scene}
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 24, boxShadow: p.well }]} />
          {wide > 0 && (
            <Lens key={wide} width={wide} height={SCENE}>
              {scene}
            </Lens>
          )}
        </View>
        <View style={styles.now}>
          <View style={{ flex: 1 }}>
            <Txt size={21} weight="medium" accessibilityRole="header" numberOfLines={1}>
              {active.length ? active.map((s) => s.name).join(' و ') : 'أصوات النوم'}
            </Txt>
            <Txt size={15} tint={p.soft}>
              {!active.length ? 'اختار صوت، ولا اخلط بزاف' : !playing ? 'موقّف' : api.secondsLeft === null ? 'ابدا العداد باش يسكت وحدو' : `يسكت بعد ${countdown(api.secondsLeft)}`}
            </Txt>
          </View>
          <RoundButton size={60} disabled={!active.length} label={playing ? 'توقيف' : 'تشغيل'} onPress={playing ? api.pause : api.play}>
            <Animated.View key={playing ? 'pause' : 'play'} entering={ZoomIn.duration(200)}>
              {playing ? (
                <Pause size={23} color={p.accent} fill={p.accent} />
              ) : (
                <Play size={23} color={active.length ? p.accent : p.faint} fill={active.length ? p.accent : p.faint} />
              )}
            </Animated.View>
          </RoundButton>
        </View>
        {active.length > 0 && (
          <View style={styles.wave}>
            <Wave on={playing} bars={42} height={30} tint={p.accent} />
          </View>
        )}
      </Surface>

      <View style={styles.body}>
        <Timer api={api} ready={active.length > 0} />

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
                style={[on ? hueStyle(p, hue, 28) : surfaceStyle(p, 'raised', 28), styles.tile]}
                onPress={() => api.toggleSound(id)}>
                <Icon3D name={icon} size={42} dim={!on} />
                <Txt size={14} tint={on ? p.hues[hue].ink : p.soft} numberOfLines={1}>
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
          <Heading>خلطات واجدة</Heading>
          <View style={styles.grid}>
            {PRESETS.map((preset) => {
              const on = same(mix, preset.mix);
              return (
                <Tap
                  key={preset.name}
                  haptic
                  aria-pressed={on}
                  style={[on ? hueStyle(p, 'violet', 27) : surfaceStyle(p, 'raisedSmall', 27), styles.preset]}
                  onPress={() => api.applyPreset(preset.mix)}>
                  <Txt size={15} tint={on ? p.hues.violet.ink : p.ink}>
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

/** Set the time, press start, and watch it count down. */
function Timer({ api, ready }: { api: MixerApi; ready: boolean }) {
  const p = usePalette();
  if (api.secondsLeft !== null) {
    return (
      <Animated.View key="running" entering={FadeIn.duration(200)} style={{ gap: 16 }}>
        <Surface kind="raised" radius={34} style={styles.running}>
          <Txt tint={p.soft}>باقي ويسكت وحدو</Txt>
          <Rolling text={countdown(api.secondsLeft)} label={`باقي ${duration(Math.ceil(api.secondsLeft / 60))}`} size={62} line={78} weight="light" />
        </Surface>
        <View style={{ flexDirection: 'row', gap: 14 }}>
          <Tap haptic style={[surfaceStyle(p, 'raisedSmall', 29), styles.action]} disabled={api.secondsLeft > (LONGEST - STEP) * 60} onPress={() => api.addTime(STEP)}>
            <Txt weight="medium">زيد 5 دقايق</Txt>
          </Tap>
          <Tap haptic style={[hueStyle(p, 'red', 29), styles.action]} onPress={api.stopTimer}>
            <Txt weight="medium" tint={p.hues.red.ink}>وقف العداد</Txt>
          </Tap>
        </View>
      </Animated.View>
    );
  }
  return (
    <Animated.View key="set" entering={FadeIn.duration(200)}>
      <Heading>يسكت وحدو بعد</Heading>
      <View style={styles.stepper}>
        <RoundButton size={54} label="زيد 5 دقايق" disabled={api.minutes >= LONGEST} onPress={() => api.chooseMinutes(api.minutes + STEP)}>
          <Plus size={22} color={p.accent} />
        </RoundButton>
        <View style={styles.minutes} accessible accessibilityLiveRegion="polite" accessibilityLabel={duration(api.minutes)}>
          {api.minutes < 60 ? (
            <>
              <Rolling text={String(api.minutes)} size={30} line={42} weight="medium" />
              <Txt size={22}>دقيقة</Txt>
            </>
          ) : (
            <Txt size={26} weight="medium">
              {duration(api.minutes)}
            </Txt>
          )}
        </View>
        <RoundButton size={54} label="نقص 5 دقايق" disabled={api.minutes <= STEP} onPress={() => api.chooseMinutes(api.minutes - STEP)}>
          <Minus size={22} color={api.minutes <= STEP ? p.faint : p.accent} />
        </RoundButton>
      </View>
      <Segmented height={50} options={TIMES} value={api.minutes} onChange={api.chooseMinutes} />
      <View style={{ height: 16 }} />
      <MorphButton disabled={!ready} label={ready ? 'ابدا العداد' : 'اختار صوت باش تبدا العداد'} onPress={api.startTimer}>
        <TimerIcon size={22} color={ready ? p.hues.key.ink : p.faint} />
        <Txt size={18} weight="medium" tint={ready ? p.hues.key.ink : p.soft}>
          {ready ? 'ابدا العداد' : 'اختار صوت باش تبدا العداد'}
        </Txt>
      </MorphButton>
    </Animated.View>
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
  running: { alignItems: 'center', paddingTop: 18, paddingBottom: 10 },
  action: { flex: 1, height: 58, alignItems: 'center', justifyContent: 'center' },
  minutes: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  wave: { paddingHorizontal: 10, paddingBottom: 6 },
  level: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 50 },
  preset: { width: '47.5%', height: 54, alignItems: 'center', justifyContent: 'center' },
});

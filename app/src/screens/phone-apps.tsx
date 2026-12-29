import { useEffect, useState } from 'react';
import { FlatList, Image, KeyboardAvoidingView, Modal, Platform, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AppGroup, PhoneApp } from '../../modules/home-widget';
import { Backdrop } from '../components/backdrop';
import { Close, Lock, Sliders } from '../components/icons';
import { RoundButton } from '../components/round-button';
import { Segmented } from '../components/segmented';
import { Surface, surfaceStyle, usePalette } from '../components/surface';
import { Tap } from '../components/tap';
import { Toggle } from '../components/toggle';
import { Txt } from '../components/txt';
import { phoneApps } from '../store/phone-apps';
import { font, MAX_WIDTH } from '../theme';

const GROUPS: { id: AppGroup; name: string }[] = [
  { id: 'talk', name: 'تواصل' },
  { id: 'work', name: 'خدمة' },
  { id: 'fun', name: 'ترفيه' },
  { id: 'tool', name: 'أدوات' },
];

/** Every app on the phone: search and open it, or change its tab on the widget. */
export function PhoneApps({ search, onClose }: { /** Start with the keyboard open. */ search?: boolean; onClose: () => void }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const [apps, setApps] = useState<PhoneApp[] | null>(null);
  const [text, setText] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    phoneApps
      ?.apps()
      .then((list) => setApps([...list].sort((a, b) => a.name.localeCompare(b.name))))
      .catch(() => setApps([]));
  }, []);

  const wanted = text.trim().toLowerCase();
  // Names that begin with what was typed come first
  const list = (apps ?? [])
    .filter((a) => a.name.toLowerCase().includes(wanted))
    .sort((a, b) => Number(b.name.toLowerCase().startsWith(wanted)) - Number(a.name.toLowerCase().startsWith(wanted)));
  // An app's package decides its tab, so its other entries change with it
  const change = (id: string, part: Partial<PhoneApp>) => setApps((old) => old && old.map((a) => (a.id.split('/')[0] === id.split('/')[0] ? { ...a, ...part } : a)));
  const start = (id: string) => {
    phoneApps?.open(id);
    onClose();
  };

  return (
    <Modal animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, alignItems: 'center', backgroundColor: p.ground }}>
        <Backdrop />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.page, { paddingTop: insets.top + 20 }]}>
          <View style={styles.head}>
            <View style={{ flex: 1 }}>
              <Txt size={24} weight="medium" accessibilityRole="header">
                تطبيقاتك
              </Txt>
              <Txt size={14} tint={p.soft}>
                اضغط على التطبيق باش تفتحو
              </Txt>
            </View>
            <RoundButton label="غلق" onPress={onClose}>
              <Close size={20} color={p.ink} />
            </RoundButton>
          </View>
          <Surface kind="well" radius={26}>
            <TextInput
              autoFocus={search}
              value={text}
              onChangeText={setText}
              onSubmitEditing={() => wanted && list[0] && start(list[0].id)}
              returnKeyType="go"
              autoCorrect={false}
              placeholder="دور على تطبيق"
              placeholderTextColor={p.soft}
              accessibilityLabel="دور على تطبيق"
              style={[styles.input, { color: p.ink }]}
            />
          </Surface>
          <FlatList
            data={list}
            keyExtractor={(a) => a.id}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: 12, paddingVertical: 4, paddingBottom: insets.bottom + 30 }}
            ListEmptyComponent={
              <Txt tint={p.soft} style={{ textAlign: 'center', paddingTop: 30 }}>
                {apps ? 'ما لقيتش تطبيق بهذا الاسم.' : 'راني نجمع في تطبيقاتك'}
              </Txt>
            }
            renderItem={({ item: a }) => (
              <View style={[surfaceStyle(p, 'raised', 30), styles.app]}>
                <View style={styles.row}>
                  <Tap haptic accessibilityLabel={`افتح ${a.name}`} style={styles.name} onPress={() => start(a.id)}>
                    {a.icon ? (
                      <Image source={{ uri: a.icon }} style={styles.icon} />
                    ) : (
                      <View style={[surfaceStyle(p, 'raisedSmall', 15), styles.icon]}>
                        <Txt weight="bold">{a.name[0]}</Txt>
                      </View>
                    )}
                    <View style={{ flex: 1, alignItems: 'flex-start' }}>
                      <Txt numberOfLines={1}>{a.name}</Txt>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Txt size={13} tint={p.soft}>
                          {GROUPS.find((g) => g.id === a.group)?.name}
                        </Txt>
                        {a.locked && <Lock size={12} color={p.accent} />}
                      </View>
                    </View>
                  </Tap>
                  <Tap haptic aria-expanded={open === a.id} accessibilityLabel={`رتب ${a.name}`} style={styles.edit} onPress={() => setOpen(open === a.id ? null : a.id)}>
                    <Sliders size={19} color={open === a.id ? p.accent : p.soft} />
                  </Tap>
                </View>
                {open === a.id && (
                  <Animated.View entering={FadeIn.duration(180)} style={{ gap: 8, padding: 8 }}>
                    <Segmented
                      options={GROUPS}
                      value={a.group}
                      onChange={(group) => {
                        phoneApps?.setGroup(a.id, group);
                        change(a.id, { group });
                      }}
                    />
                    <Toggle
                      label={`نفس 5 ثواني قبل ${a.name}`}
                      text="خذ نفس 5 ثواني قبل ما يتحل"
                      icon={Lock}
                      on={a.locked}
                      onChange={(locked) => {
                        phoneApps?.setLocked(a.id, locked);
                        change(a.id, { locked });
                      }}
                    />
                  </Animated.View>
                )}
              </View>
            )}
          />
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, width: '100%', maxWidth: MAX_WIDTH, paddingHorizontal: 18, gap: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 8 },
  input: { width: '100%', height: 52, paddingHorizontal: 20, fontFamily: font.regular, fontSize: 16, textAlign: 'right', ...({ outlineStyle: 'none' } as object) },
  app: { padding: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  icon: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  edit: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});

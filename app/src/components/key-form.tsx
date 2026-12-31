import { useState } from 'react';
import { Linking, StyleSheet, TextInput, View } from 'react-native';

import { font } from '../theme';
import { Check } from './icons';
import { RoundButton } from './round-button';
import { Surface, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

const KEYS_PAGE = 'https://elevenlabs.io/app/settings/api-keys';

/** Asked once: the key that turns speech into text. */
export function KeyForm({ onSave }: { onSave: (key: string) => void }) {
  const p = usePalette();
  const [key, setKey] = useState('');
  const ok = key.trim().length > 20;
  return (
    <View style={{ gap: 10 }}>
      <Tap accessibilityRole="link" onPress={() => Linking.openURL(KEYS_PAGE)}>
        <Txt size={14}>
          صوتك محفوظ. باش نكتبو، الصق مفتاح ElevenLabs، مرة وحدة برك.{' '}
          <Txt size={14} weight="medium" tint={p.accent}>
            جيبو من هنا
          </Txt>
        </Txt>
      </Tap>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Surface kind="well" radius={18} style={{ flex: 1 }}>
          <TextInput
            value={key}
            onChangeText={setKey}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            placeholder="الصق المفتاح هنا"
            placeholderTextColor={p.soft}
            accessibilityLabel="مفتاح ElevenLabs"
            style={[styles.key, { color: p.ink }]}
          />
        </Surface>
        <RoundButton label="احفظ المفتاح" onPress={() => ok && onSave(key)}>
          <Check size={20} color={ok ? p.accent : p.faint} strokeWidth={2.6} />
        </RoundButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  key: { width: '100%', height: 48, paddingHorizontal: 16, fontFamily: font.regular, fontSize: 15, textAlign: 'right', ...({ outlineStyle: 'none' } as object) },
});

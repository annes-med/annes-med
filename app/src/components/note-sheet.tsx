import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import type { Voice } from '../audio/voice-types';
import type { Note, NoteDraft } from '../store/use-notes';
import { font, isWeb, type Hue } from '../theme';
import { PinTop, Trash } from './icons';
import { RoundButton } from './round-button';
import { Sheet } from './sheet';
import { hueStyle, Surface, surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';
import { VoiceField } from './voice-field';

type NoteHue = Exclude<Hue, 'key'>;
const COLORS: Record<NoteHue, string> = { violet: 'بنفسجي', blue: 'أزرق', teal: 'أخضر', gold: 'ذهبي', red: 'أحمر', pink: 'وردي' };

type Props = { note?: Note; record?: boolean; onQuiet: () => void; onSave: (draft: NoteDraft) => void; onRemove: () => void; onClose: () => void };

export function NoteSheet({ note, record, onQuiet, onSave, onRemove, onClose }: Props) {
  const p = usePalette();
  const [text, setText] = useState(note?.text ?? '');
  const [voice, setVoice] = useState<Voice | undefined>(note?.voice);
  const [hue, setHue] = useState<Hue>(note?.hue ?? 'violet');
  const [pinned, setPinned] = useState(!!note?.pinned);
  const [busy, setBusy] = useState(false);

  const ok = (text.trim() !== '' || voice !== undefined) && !busy;
  const changed = text !== (note?.text ?? '') || voice?.id !== note?.voice?.id || hue !== (note?.hue ?? 'violet') || pinned !== !!note?.pinned;
  const submit = () => ok && onSave({ text: text.trim(), voice, hue, pinned });

  return (
    // A tap outside keeps what was written
    <Sheet
      title={note ? 'ملاحظة' : 'ملاحظة جديدة'}
      onClose={() => (ok && changed ? submit() : onClose())}
      side={
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Tap haptic accessibilityRole="switch" aria-checked={pinned} accessibilityLabel="ثبتها الفوق" style={[pinned ? hueStyle(p, 'key', 24) : surfaceStyle(p, 'raisedSmall', 24), styles.pin]} onPress={() => setPinned(!pinned)}>
            <PinTop size={20} color={pinned ? p.hues.key.ink : p.accent} />
          </Tap>
          {note && (
            <RoundButton label="امسح الملاحظة" onPress={onRemove}>
              <Trash size={20} color={p.accent} />
            </RoundButton>
          )}
        </View>
      }>
      <Surface kind="well" radius={22} style={{ flexShrink: 1 }}>
        <TextInput
          autoFocus={!note && !record}
          value={text}
          onChangeText={setText}
          multiline
          placeholder="اكتب واش جاك في بالك"
          placeholderTextColor={p.soft}
          accessibilityLabel="الملاحظة"
          style={[styles.input, { color: p.ink }, isWeb && { textAlign: 'right' }]}
        />
      </Surface>
      <VoiceField voice={voice} auto={record} onChange={setVoice} onText={(said) => setText((now) => `${now.trim()} ${said}`.trim())} onBusy={setBusy} onQuiet={onQuiet} />
      <View accessibilityRole="radiogroup" accessibilityLabel="اللون" style={styles.colors}>
        {(Object.keys(COLORS) as NoteHue[]).map((h) => (
          <Tap key={h} haptic accessibilityRole="radio" aria-checked={h === hue} accessibilityLabel={COLORS[h]} style={styles.color} onPress={() => setHue(h)}>
            <View style={[hueStyle(p, h, 16), { width: 32, height: 32 }, h === hue && { outlineWidth: 2.5, outlineStyle: 'solid', outlineColor: p.ink, outlineOffset: 3 }]} />
          </Tap>
        ))}
      </View>
      <Tap style={[ok ? hueStyle(p, 'key', 27) : surfaceStyle(p, 'well', 27), styles.save]} disabled={!ok} haptic onPress={submit}>
        <Txt size={17} weight="medium" tint={ok ? p.hues.key.ink : p.faint}>
          احفظ
        </Txt>
      </Tap>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  pin: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  input: { width: '100%', height: 190, padding: 18, fontFamily: font.regular, fontSize: 17, lineHeight: 27, textAlignVertical: 'top', ...({ outlineStyle: 'none' } as object) },
  colors: { flexDirection: 'row', justifyContent: 'space-between' },
  color: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  save: { height: 54, alignItems: 'center', justifyContent: 'center' },
});

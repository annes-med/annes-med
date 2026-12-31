import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HoldMic } from '../components/hold-mic';
import { Icon3D } from '../components/icon3d';
import { PinTop, Plus } from '../components/icons';
import { NoteSheet } from '../components/note-sheet';
import { QuickVoice, useQuickVoice } from '../components/quick-voice';
import { RoundButton } from '../components/round-button';
import { hueStyle, onHue, PaletteContext, Surface, usePalette } from '../components/surface';
import { Tap } from '../components/tap';
import { Txt } from '../components/txt';
import { Undo } from '../components/undo';
import { VoiceButton } from '../components/voice-button';
import { dayOfTime } from '../store/dates';
import type { Note, NotesApi } from '../store/use-notes';
import { font } from '../theme';

/** A search field appears once there is something to search through. */
const SEARCH_FROM = 6;

export function Notes({ api, bottom, onQuiet }: { api: NotesApi; bottom: number; onQuiet: () => void }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState<{ note?: Note } | null>(null);
  const [removed, setRemoved] = useState<Note | null>(null);
  const [search, setSearch] = useState('');
  const latest = useRef(api);
  latest.current = api;
  const voice = useQuickVoice({
    kind: 'note',
    onQuiet,
    onVoice: (made) => {
      setRemoved(null);
      return api.put({ text: '', voice: made, hue: 'violet' });
    },
    onText: (id, text) => {
      // It may have been changed or deleted in the meantime
      const note = latest.current.notes.find((n) => n.id === id);
      if (note) latest.current.put({ ...note, text: `${note.text}\n${text}`.trim() }, id);
      return `تكتبت: ${text}`;
    },
  });
  if (!api.ready) return null;

  const searching = api.notes.length >= SEARCH_FROM;
  const list = searching ? api.notes.filter((n) => n.text.includes(search.trim())) : api.notes;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, gap: 18, paddingHorizontal: 18, paddingTop: insets.top + 24, paddingBottom: bottom + 90 }} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <Txt size={24} weight="medium" accessibilityRole="header" style={{ flex: 1 }}>
            ملاحظات
          </Txt>
          <HoldMic size={54} label="ملاحظة بصوتك" hold={voice.hold} />
          <RoundButton size={54} label="ملاحظة جديدة" onPress={() => setSheet({})}>
            <Plus size={24} color={p.ink} />
          </RoundButton>
        </View>

        {searching && (
          <Surface kind="well" radius={26}>
            <TextInput value={search} onChangeText={setSearch} placeholder="دور في ملاحظاتك" placeholderTextColor={p.soft} accessibilityLabel="دور في ملاحظاتك" style={[styles.input, { color: p.ink }]} />
          </Surface>
        )}

        {list.map((note) => {
          const q = onHue(p, note.hue);
          return (
          <PaletteContext.Provider key={note.id} value={q}>
          <Animated.View entering={FadeIn.duration(200)} layout={LinearTransition.duration(220)} style={[hueStyle(p, note.hue, 28), styles.note]}>
            <Tap accessibilityLabel={`افتح: ${note.text || 'تسجيل صوتي'}`} style={{ flex: 1, gap: 6 }} onPress={() => setSheet({ note })}>
              <Txt size={17} numberOfLines={6}>
                {note.text || 'تسجيل صوتي'}
              </Txt>
              <View style={styles.foot}>
                {note.pinned && <PinTop size={14} color={q.ink} />}
                <Txt size={13} tint={q.soft}>
                  {dayOfTime(note.at)}
                </Txt>
              </View>
            </Tap>
            {note.voice && <VoiceButton voice={note.voice} title={note.text || 'تسجيل صوتي'} />}
          </Animated.View>
          </PaletteContext.Provider>
          );
        })}

        {api.notes.length === 0 && (
          <View style={styles.empty}>
            <Icon3D name="note" size={96} />
            <Txt tint={p.soft} style={{ textAlign: 'center' }}>
              اضغط على + واكتب فكرتك، ولا خليك ضاغط على الميكروفون وقولها.
            </Txt>
          </View>
        )}
        {api.notes.length > 0 && list.length === 0 && (
          <Txt tint={p.soft} style={{ textAlign: 'center', paddingTop: 20 }}>
            ما لقيت والو بهذي الكلمة.
          </Txt>
        )}
      </ScrollView>

      {removed && (
        <Undo
          key={removed.id}
          bottom={bottom}
          text={`تمسحت: ${removed.text || 'تسجيل صوتي'}`}
          onGone={() => setRemoved(null)}
          onUndo={() => {
            api.restore(removed);
            setRemoved(null);
          }}
        />
      )}
      <QuickVoice voice={voice} bottom={bottom} onEdit={(id) => setSheet({ note: api.notes.find((n) => n.id === id) })} />
      {sheet && (
        <NoteSheet
          note={sheet.note}
          onQuiet={onQuiet}
          onClose={() => setSheet(null)}
          onSave={(draft) => {
            api.put(draft, sheet.note?.id);
            setSheet(null);
          }}
          onRemove={() => {
            voice.clear();
            api.remove(sheet.note!.id);
            setRemoved(sheet.note!);
            setSheet(null);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 8 },
  input: { width: '100%', height: 52, paddingHorizontal: 20, fontFamily: font.regular, fontSize: 16, textAlign: 'right', ...({ outlineStyle: 'none' } as object) },
  note: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 16 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, paddingHorizontal: 40 },
});

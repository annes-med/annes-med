import { StyleSheet } from 'react-native';

import { useVoice } from '../audio/voice-player';
import { clock, type Voice } from '../audio/voice-types';
import { Pause, Play } from './icons';
import { surfaceStyle, usePalette } from './surface';
import { Tap } from './tap';
import { Txt } from './txt';

export function VoiceButton({ voice, title }: { voice: Voice; title: string }) {
  const p = usePalette();
  const { playing, toggle } = useVoice(voice.id);
  const Icon = playing ? Pause : Play;
  return (
    <Tap haptic accessibilityLabel={`${playing ? 'وقف' : 'اسمع'}: ${title}`} style={[surfaceStyle(p, playing ? 'well' : 'raisedSmall', 20), styles.voice]} onPress={toggle}>
      <Icon size={14} color={p.accent} fill={p.accent} />
      <Txt size={14}>{clock(voice.seconds)}</Txt>
    </Tap>
  );
}

const styles = StyleSheet.create({
  voice: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 12 },
});

import { requestRecordingPermissionsAsync, RecordingPresets, useAudioRecorder } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { useMemo } from 'react';

import { loudness, type Packed, type RecorderApi } from './voice-types';

const folder = () => new Directory(Paths.document, 'voices');
// Speech needs one channel; about a third of a megabyte a minute
const FORMAT = { ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, bitRate: 40000, isMeteringEnabled: true };

export function useRecorder(): RecorderApi {
  const recorder = useAudioRecorder(FORMAT);
  return useMemo(
    () => ({
      async start() {
        const { granted } = await requestRecordingPermissionsAsync();
        if (!granted) return false;
        await recorder.prepareToRecordAsync();
        recorder.record();
        return true;
      },
      async stop() {
        await recorder.stop();
        if (!recorder.uri) return null;
        const id = `${Date.now().toString(36)}.m4a`;
        folder().create({ intermediates: true, idempotent: true });
        await new File(recorder.uri).move(new File(folder(), id));
        return id;
      },
      async cancel() {
        await recorder.stop();
        if (recorder.uri) new File(recorder.uri).delete();
      },
      level: () => loudness(recorder.getStatus().metering ?? -160),
    }),
    [recorder],
  );
}

export const voiceUri = async (id: string) => new File(folder(), id).uri;

export const voiceFile = async (id: string): Promise<Blob> => new File(folder(), id);

export const hasVoice = async (id: string) => new File(folder(), id).exists;

export const packVoice = async (id: string): Promise<Packed> => ({ mime: 'audio/mp4', audio: await new File(folder(), id).base64() });

export async function unpackVoice(id: string, { audio }: Packed) {
  if (!/^[\w-]+(\.\w+)?$/.test(id)) throw new Error('bad recording name');
  folder().create({ intermediates: true, idempotent: true });
  await new File(folder(), id).write(Uint8Array.from(atob(audio), (c) => c.charCodeAt(0)));
}

/** Delete recordings that no task uses any more. */
export async function pruneVoices(keep: Set<string>) {
  if (!folder().exists) return;
  for (const file of folder().list()) if (!keep.has(file.name)) file.delete();
}

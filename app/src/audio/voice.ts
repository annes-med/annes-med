import { requestRecordingPermissionsAsync, RecordingPresets, useAudioRecorder } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { useMemo } from 'react';

import type { RecorderApi } from './voice-types';

const folder = () => new Directory(Paths.document, 'voices');
// Speech needs one channel; about half a megabyte a minute
const FORMAT = { ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, bitRate: 64000 };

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
    }),
    [recorder],
  );
}

export const voiceUri = async (id: string) => new File(folder(), id).uri;

/** Delete recordings that no task uses any more. */
export async function pruneVoices(keep: Set<string>) {
  if (!folder().exists) return;
  for (const file of folder().list()) if (!keep.has(file.name)) file.delete();
}

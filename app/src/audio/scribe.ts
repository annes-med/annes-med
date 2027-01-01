import { requestRecordingPermissionsAsync, RecordingPresets, useAudioRecorder } from 'expo-audio';
import { deleteAsync, FileSystemUploadType, uploadAsync } from 'expo-file-system/legacy';
import { useState } from 'react';

import type { Engine, Heard, Writing } from './listener';
import { SCRIBE_KEY } from './scribe-key';
import { RULES } from './writing-rules';

// Speech needs one channel; about a third of a megabyte a minute
const FORMAT = { ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, bitRate: 64000, isMeteringEnabled: true };
const PATIENCE = 60_000;

/** The service refused the key or the credit ran out: the phone's own recognition is used until the app is opened again. */
let off = false;

const ask = (uri: string, rules?: string) =>
  Promise.race([
    uploadAsync('https://api.elevenlabs.io/v1/speech-to-text', uri, {
      httpMethod: 'POST',
      uploadType: FileSystemUploadType.MULTIPART,
      fieldName: 'file',
      mimeType: 'audio/mp4',
      headers: { 'xi-api-key': SCRIBE_KEY },
      parameters: {
        model_id: 'scribe_v3',
        tag_audio_events: 'false',
        no_verbatim: 'true',
        numbers_format: 'digits',
        timestamps_granularity: 'none',
        ...(rules ? { transcript_edit: rules } : null),
      },
    }),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('slow')), PATIENCE)),
  ]);

async function write(uri: string, kind: Writing): Promise<Heard> {
  const again = () => write(uri, kind);
  try {
    let answer = await ask(uri, RULES[kind]).catch(() => ask(uri, RULES[kind])); // a weak network gets a second chance
    // The tidying was refused: the plain words are better than none
    if (answer.status === 400 || answer.status === 422) answer = await ask(uri);
    const body = JSON.parse(answer.body);
    if (answer.status === 200) {
      deleteAsync(uri, { idempotent: true }).catch(() => {});
      const said = String(body.text ?? '').trim();
      const tidy = String(body.edited_transcript?.edited_text ?? '').trim();
      // Tidying makes it shorter. Much longer means something was added.
      const text = said && tidy && tidy.length <= said.length * 1.5 + 30 ? tidy : said;
      return text ? { text } : { text, problem: 'empty' };
    }
    if ([401, 402, 403].includes(answer.status)) {
      off = true;
      deleteAsync(uri, { idempotent: true }).catch(() => {});
      return { text: '', problem: 'switched', trace: `${answer.status} ${body?.detail?.status ?? ''}`.trim() };
    }
    return { text: '', problem: 'network', trace: String(answer.status), again };
  } catch (error) {
    return { text: '', problem: 'network', trace: String(error instanceof Error ? error.message : error).slice(0, 60), again };
  }
}

/** Records, then has it written down by AI: what was meant, not every sound. Null when there is no key. */
export function useScribe(kind: Writing): Engine | null {
  const recorder = useAudioRecorder(FORMAT);
  const [engine] = useState<Engine>(() => ({
    async start() {
      if (!(await requestRecordingPermissionsAsync()).granted) return 'refused';
      try {
        await recorder.prepareToRecordAsync();
        recorder.record();
        return null;
      } catch {
        off = true;
        return 'switched';
      }
    },
    async stop(): Promise<Heard> {
      await recorder.stop();
      return recorder.uri ? write(recorder.uri, kind) : { text: '', problem: 'empty' };
    },
    cancel() {
      if (!recorder.isRecording) return;
      recorder
        .stop()
        .then(() => (recorder.uri ? deleteAsync(recorder.uri, { idempotent: true }) : undefined))
        .catch(() => {});
    },
    // Decibels below full scale: silence is 0, a close voice is near 1
    level: () => Math.min(1, Math.max(0, ((recorder.getStatus().metering ?? -160) + 50) / 40)),
  }));
  return SCRIBE_KEY && !off ? engine : null;
}

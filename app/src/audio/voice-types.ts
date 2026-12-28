/** A recording kept on the phone; `id` is its file name. */
export type Voice = { id: string; seconds: number };

/** A recording on its way to the other phone, as text. */
export type Packed = { mime: string; audio: string };

export type RecorderApi = {
  /** False when the microphone is not allowed. */
  start: () => Promise<boolean>;
  /** The new recording's id, or null when nothing was recorded. */
  stop: () => Promise<string | null>;
  /** Stop and keep nothing. */
  cancel: () => Promise<void>;
  /** How loud the voice is right now, 0 to 1. */
  level: () => number;
};

/** Decibels below full scale to a bar height: silence is 0, a close voice is near 1. */
export const loudness = (db: number) => Math.min(1, Math.max(0, (db + 50) / 40));

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

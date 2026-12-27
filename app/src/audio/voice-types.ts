/** A recording kept on the phone; `id` is its file name. */
export type Voice = { id: string; seconds: number };

export type RecorderApi = {
  /** False when the microphone is not allowed. */
  start: () => Promise<boolean>;
  /** The new recording's id, or null when nothing was recorded. */
  stop: () => Promise<string | null>;
};

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

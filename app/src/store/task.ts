import type { Voice } from '../audio/voice-types';

export type Task = {
  id: string;
  title: string;
  /** Every day from `date`, or once on `date`. */
  daily: boolean;
  date: string;
  /** HH:MM, optional. */
  time?: string;
  /** Ring at `time`. */
  remind?: boolean;
  voice?: Voice;
  /** Days on which the task was completed. */
  done: string[];
};

/** The title of a recording that was not written down yet. */
export const VOICE_TITLE = 'تسجيل صوتي';

export type Draft = Pick<Task, 'title' | 'daily' | 'date' | 'time' | 'remind' | 'voice'>;

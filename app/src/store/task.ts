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

export type Draft = Pick<Task, 'title' | 'daily' | 'date' | 'time' | 'remind' | 'voice'>;

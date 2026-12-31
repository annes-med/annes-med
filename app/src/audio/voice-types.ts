/** A recording kept on the phone from before speech was written straight away; `id` is its file name. */
export type Voice = { id: string; seconds: number };

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

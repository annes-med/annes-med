import type { Engine, Writing } from './listener';

/** The preview is a public page, so it has no key and listens with the browser. */
export const useScribe = (_kind: Writing): Engine | null => null;

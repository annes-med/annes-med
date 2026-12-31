import { useCallback, useEffect, useRef, useState } from 'react';

import type { Voice } from '../audio/voice-types';
import type { Hue } from '../theme';
import { load, save } from './storage';

export type Note = { id: string; text: string; voice?: Voice; hue: Hue; pinned?: boolean; /** Last change. */ at: number };
export type NoteDraft = Pick<Note, 'text' | 'voice' | 'hue' | 'pinned'>;

export const NOTES_KEY = 'notes.v1';

export function useNotes() {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const latest = useRef<Note[]>([]);

  const show = useCallback((list: Note[]) => {
    latest.current = list;
    setNotes(list);
  }, []);
  useEffect(() => {
    load<Note[]>(NOTES_KEY).then((saved) => show(saved ?? []));
  }, [show]);

  const change = (list: Note[]) => {
    show(list);
    save(NOTES_KEY, list);
  };

  return {
    ready: notes !== null,
    /** Pinned ones first, then the newest. */
    notes: [...(notes ?? [])].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.at - a.at),
    put: (draft: NoteDraft, id?: string) => {
      const note = { ...draft, id: id ?? Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: Date.now() };
      change([note, ...latest.current.filter((n) => n.id !== id)]);
      return note.id;
    },
    remove: (id: string) => change(latest.current.filter((n) => n.id !== id)),
    restore: (note: Note) => change([note, ...latest.current]),
  };
}

export type NotesApi = ReturnType<typeof useNotes>;

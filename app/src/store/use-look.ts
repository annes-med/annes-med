import { useCallback, useEffect, useState } from 'react';

import { isWeb, LOOKS, type Look } from '../theme';
import { load, save } from './storage';

/** The page made for comparing the looks keeps the choices always in sight. */
export const COMPARING = isWeb && typeof location !== 'undefined' && location.pathname.includes('/styles/');
const KEY = COMPARING ? 'look.styles2' : 'look.v1';

export function useLook() {
  const [look, set] = useState<Look>(COMPARING ? 'rumman' : 'glass');
  useEffect(() => {
    load<Look>(KEY).then((saved) => saved && LOOKS[saved] && set(saved));
  }, []);
  const setLook = useCallback((next: Look) => {
    set(next);
    save(KEY, next);
  }, []);
  return { look, setLook };
}

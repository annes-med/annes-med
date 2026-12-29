import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** The time, renewed every 15 seconds and whenever the app is opened again. */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const renew = () => setNow(new Date());
    const timer = setInterval(renew, 15_000);
    const sub = AppState.addEventListener('change', renew);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return now;
}

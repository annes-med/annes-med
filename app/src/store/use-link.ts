import { useEffect, useRef } from 'react';
import { Linking } from 'react-native';

import { homeWidget } from '../../modules/home-widget';

/** Where a button on the widget wants to go: `yawmi://voice` gives "voice". */
export function useLink(go: (place: string) => void) {
  const latest = useRef(go);
  latest.current = go;
  useEffect(() => {
    if (!homeWidget) return;
    const follow = (url: string | null) => {
      const place = url?.match(/^yawmi:\/\/(\w+)/)?.[1];
      if (place) latest.current(place);
    };
    follow(homeWidget.startLink());
    const sub = Linking.addEventListener('url', ({ url }) => follow(url));
    return () => sub.remove();
  }, []);
}

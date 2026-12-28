import AsyncStorage from '@react-native-async-storage/async-storage';

import { HERS } from '../who';

// Both apps can be open in one browser; on phones each has its own storage anyway
const name = (key: string) => (HERS ? `hers.${key}` : key);

export async function load<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(name(key));
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function save(key: string, value: unknown) {
  AsyncStorage.setItem(name(key), JSON.stringify(value)).catch(() => {});
}

import { createClient, type RealtimeChannel } from '@supabase/supabase-js';

import type { Packed } from '../audio/voice-types';
import { isWeb } from '../theme';
import { load, save } from './storage';

// Both are public by design: nothing can be read or written without the home's secret code.
const URL = 'https://nzwdlfbcndzqkofssawb.supabase.co';
const PUBLISHABLE = 'sb_publishable_sROhzt3-d4LHTAhlN8Ffow_XO1_CsL4';

export type Row = { id: string; data: Record<string, unknown>; deleted: boolean; step: number };
export type Change = { id: string; data?: object; deleted?: boolean };

const client = createClient(URL, PUBLISHABLE, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });

const KEY = 'home.v1';

/** The home's code: from the private link (#home=…), from the phone build, or saved earlier. Never in the public code. */
export async function homeCode(): Promise<string | null> {
  if (isWeb && location.hash.startsWith('#home=')) {
    const code = decodeURIComponent(location.hash.slice(6));
    history.replaceState(null, '', location.pathname + location.search);
    save(KEY, code);
    return code;
  }
  return process.env.EXPO_PUBLIC_HOME || (await load<string>(KEY));
}

export async function pull(code: string, since: number): Promise<Row[]> {
  const { data, error } = await client.rpc('yawmi_pull', { code, since });
  if (error) throw error;
  return data as Row[];
}

export async function push(code: string, items: Change[]) {
  const { error } = await client.rpc('yawmi_push', { code, items });
  if (error) throw error;
}

export async function sendVoice(code: string, voice: string, { mime, audio }: Packed) {
  const { error } = await client.rpc('yawmi_voice_put', { code, voice, mime, audio });
  // 23514: too long for the server. It stays on this phone only
  if (error && error.code !== '23514') throw error;
}

export async function getVoice(code: string, voice: string): Promise<Packed | null> {
  const { data, error } = await client.rpc('yawmi_voice_get', { code, voice });
  if (error) throw error;
  return (data as Packed[])[0] ?? null;
}

/** A line between the phones that only says "something changed". */
export function listen(code: string, onChange: () => void) {
  const channel: RealtimeChannel = client.channel(`home-${code.slice(0, 12)}`);
  let open = false;
  channel.on('broadcast', { event: 'changed' }, onChange).subscribe((status) => {
    open = status === 'SUBSCRIBED';
    if (open) onChange();
  });
  return {
    tell: () => void (open && channel.send({ type: 'broadcast', event: 'changed', payload: {} })),
    close: () => void client.removeChannel(channel),
  };
}

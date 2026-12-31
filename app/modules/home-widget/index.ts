import { requireOptionalNativeModule } from 'expo';

export type WidgetKind = 'today' | 'apps';
export type AppGroup = 'talk' | 'work' | 'fun' | 'tool';
/** `locked` apps ask for a breath before they open. */
export type PhoneApp = { id: string; name: string; group: AppGroup; locked: boolean; icon?: string };

/** What on this phone can keep an alert from ringing. */
export type PhoneAlerts = {
  /** The ringer is off, or notifications have no volume. */
  silent: boolean;
  alarmMuted: boolean;
  /** Do not disturb is on. */
  quiet: boolean;
  /** Left alone by the battery saver. */
  battery: boolean;
  restricted: boolean;
  exact: boolean;
  brand: string;
  /** A make that stops apps on its own unless they may start by themselves. */
  strict: boolean;
};
export type SettingsPage = 'battery' | 'sound' | 'exact' | 'channel' | 'autostart';

type HomeWidget = {
  /** What the widgets show, for today and the days after it. */
  save(json: string): void;
  placed(kind: WidgetKind): boolean;
  /** Asks the phone to put a widget on the home screen. False when it cannot. */
  pin(kind: WidgetKind): boolean;
  apps(): Promise<PhoneApp[]>;
  setGroup(id: string, group: AppGroup): void;
  setLocked(id: string, on: boolean): void;
  open(id: string): void;
  alerts(): PhoneAlerts;
  settings(page: SettingsPage, channel: string | null): void;
  /** The link the app was started with, unless it only came back from the recent apps. */
  startLink(): string | null;
};

export const homeWidget = requireOptionalNativeModule<HomeWidget>('HomeWidget');

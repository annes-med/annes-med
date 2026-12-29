import { requireOptionalNativeModule } from 'expo';

export type WidgetKind = 'today' | 'apps';
export type AppGroup = 'talk' | 'work' | 'fun' | 'tool';
/** `locked` apps ask for a breath before they open. */
export type PhoneApp = { id: string; name: string; group: AppGroup; locked: boolean; icon?: string };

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
  /** The link the app was started with, unless it only came back from the recent apps. */
  startLink(): string | null;
};

export const homeWidget = requireOptionalNativeModule<HomeWidget>('HomeWidget');

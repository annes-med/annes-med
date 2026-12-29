import { requireOptionalNativeModule } from 'expo';

type HomeWidget = {
  /** What the widget shows, for today and the days after it. */
  save(json: string): void;
  placed(): boolean;
  /** Asks the phone to put the widget on the home screen. False when it cannot. */
  pin(): boolean;
};

export const homeWidget = requireOptionalNativeModule<HomeWidget>('HomeWidget');

import { requireOptionalNativeModule } from 'expo';

type SleepLock = { acquire(timeoutMs: number): void; release(): void };

export const sleepLock = requireOptionalNativeModule<SleepLock>('SleepLock');

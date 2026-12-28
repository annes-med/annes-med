import { isWeb } from './theme';

/** The same code makes two apps: the full one, and one with only the daily tasks. */
export const HERS = isWeb ? typeof location !== 'undefined' && /\/hers(\/|$)/.test(location.pathname) : process.env.EXPO_PUBLIC_WHO === 'hers';
export type Who = 'him' | 'her';
export const ME: Who = HERS ? 'her' : 'him';

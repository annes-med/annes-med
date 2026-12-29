import { Platform } from 'react-native';

/** Lit glass over a dark sky. Text is light; colour comes from the glass behind it. */
const line = 'inset 0px 0px 0px 1.5px rgba(214,205,255,0.26), inset 0px 1.5px 1px rgba(255,255,255,0.3)';

export const glass = {
  ground: '#120E30',
  sheet: '#1D1748',
  ink: '#F6F4FF',
  soft: '#C2BBE8',
  faint: '#8680B4',
  accent: '#FFC256',
  /** Cards: see-through. */
  raisedFill: 'linear-gradient(150deg, rgba(142,122,255,0.24), rgba(60,48,140,0.2))',
  raised: `${line}, 0px 14px 30px rgba(4,2,22,0.4)`,
  /** Buttons: brighter glass. */
  raisedSmallFill: 'linear-gradient(180deg, rgba(190,176,255,0.34), rgba(110,92,210,0.26))',
  raisedSmall: `${line}, 0px 6px 14px rgba(4,2,22,0.38)`,
  /** Cut into the glass. */
  wellFill: 'linear-gradient(180deg, rgba(10,6,40,0.42), rgba(40,30,96,0.34))',
  well: 'inset 0px 0px 0px 1.5px rgba(190,180,255,0.16), inset 0px 3px 8px rgba(4,2,22,0.4)',
  /** Things that float over the page, so nothing shows through. */
  barFill: 'linear-gradient(180deg, #372B78, #231A56)',
  bar: `${line}, 0px 12px 28px rgba(4,2,22,0.6)`,
};
export type Palette = typeof glass;

/** Coloured glass: from the deep end to the bright end, and the glow under it. */
export const hues = {
  gold: ['#5C4320', '#A87A22', '255,180,40'],
  violet: ['#3C2C80', '#6B4FD0', '140,110,255'],
  blue: ['#1C2B78', '#2F55D8', '60,110,255'],
  teal: ['#15414F', '#1E8A8C', '40,200,190'],
  red: ['#5A2030', '#B8403C', '255,90,80'],
  pink: ['#5A2258', '#B83E94', '255,95,200'],
} as const;
export type Hue = keyof typeof hues;

export const font = {
  light: 'Alexandria_300Light',
  regular: 'Alexandria_400Regular',
  medium: 'Alexandria_500Medium',
  bold: 'Alexandria_700Bold',
};

export const MAX_WIDTH = 480;
export const isWeb = Platform.OS === 'web';

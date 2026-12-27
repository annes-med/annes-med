import { Platform } from 'react-native';

/** One soft material, lit from the top left. Day and night are the same surface in different light. */
export type Palette = {
  ground: string;
  ink: string;
  soft: string;
  faint: string;
  accent: string;
  raisedFill: string;
  raised: string;
  raisedSmall: string;
  wellFill: string;
  well: string;
};

export const day: Palette = {
  ground: '#DFE4EC',
  ink: '#262B33',
  soft: '#59626F',
  faint: '#939DAC',
  accent: '#CB4617',
  raisedFill: 'linear-gradient(145deg, #F1F3F7, #DADFE8)',
  raised: '-9px -9px 20px rgba(255,255,255,0.85), 10px 12px 26px rgba(148,160,184,0.5)',
  raisedSmall: '-3px -3px 7px rgba(255,255,255,0.95), 4px 4px 9px rgba(148,160,184,0.55)',
  wellFill: 'linear-gradient(145deg, #D3D9E3, #E2E7EE)',
  well: 'inset 4px 4px 9px rgba(148,160,184,0.5), inset -3px -3px 7px rgba(255,255,255,0.85)',
};

export const night: Palette = {
  ground: '#20252F',
  ink: '#E9ECF3',
  soft: '#A3ACBE',
  faint: '#6E788C',
  accent: '#FF8A55',
  raisedFill: 'linear-gradient(145deg, #2D3441, #1F242E)',
  raised: '-7px -7px 18px rgba(78,90,114,0.22), 9px 10px 22px rgba(5,7,11,0.6)',
  raisedSmall: '-3px -3px 7px rgba(84,97,122,0.28), 4px 4px 9px rgba(5,7,11,0.62)',
  wellFill: 'linear-gradient(145deg, #171B23, #232934)',
  well: 'inset 4px 4px 9px rgba(5,7,11,0.62), inset -3px -3px 7px rgba(78,90,114,0.2)',
};

export const font = {
  light: 'Alexandria_300Light',
  regular: 'Alexandria_400Regular',
  medium: 'Alexandria_500Medium',
  bold: 'Alexandria_700Bold',
};

export const MAX_WIDTH = 480;
export const isWeb = Platform.OS === 'web';

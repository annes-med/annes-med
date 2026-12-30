import { Platform } from 'react-native';

export type Hue = 'key' | 'gold' | 'violet' | 'blue' | 'teal' | 'red' | 'pink';
/** A coloured surface and the ink that reads on it. */
type Paint = { fill: string; shadow: string; ink: string };

export type Palette = {
  dark: boolean;
  /** One plain colour per surface, no light and no glass. */
  flat: boolean;
  ground: string;
  /** Hides the page under the tab bar. */
  fade: string;
  sheet: string;
  shade: string;
  ink: string;
  soft: string;
  faint: string;
  accent: string;
  /** Sliders, charts and rings. */
  fill: string;
  raisedFill: string;
  raised: string;
  raisedSmallFill: string;
  raisedSmall: string;
  wellFill: string;
  well: string;
  /** Things that float over the page, so nothing shows through. */
  barFill: string;
  bar: string;
  barInk: string;
  scene: { sky: string; far: string; near: string };
  hues: Record<Hue, Paint>;
};

const fadeTo = (rgb: string) => `linear-gradient(180deg, rgba(${rgb},0), rgba(${rgb},0.94) 45%, rgba(${rgb},0.98))`;

const line = 'inset 0px 0px 0px 1.5px rgba(214,205,255,0.26), inset 0px 1.5px 1px rgba(255,255,255,0.3)';
const lit = (deep: string, bright: string, glow: string): Paint => ({
  fill: `linear-gradient(90deg, ${deep}, ${bright})`,
  shadow: `inset 0px 0px 0px 1.5px rgba(255,255,255,0.24), inset 0px 1.5px 1px rgba(255,255,255,0.34), 0px 7px 18px rgba(${glow},0.38)`,
  ink: '#F6F4FF',
});

/** Lit glass over a dark sky. */
const glass: Palette = {
  dark: true,
  flat: false,
  ground: '#120E30',
  fade: fadeTo('18,14,48'),
  sheet: '#1D1748',
  shade: 'rgba(6,3,26,0.6)',
  ink: '#F6F4FF',
  soft: '#C2BBE8',
  faint: '#8680B4',
  accent: '#FFC256',
  fill: '#6F8CFF',
  raisedFill: 'linear-gradient(150deg, rgba(142,122,255,0.24), rgba(60,48,140,0.2))',
  raised: `${line}, 0px 14px 30px rgba(4,2,22,0.4)`,
  raisedSmallFill: 'linear-gradient(180deg, rgba(190,176,255,0.34), rgba(110,92,210,0.26))',
  raisedSmall: `${line}, 0px 6px 14px rgba(4,2,22,0.38)`,
  wellFill: 'linear-gradient(180deg, rgba(10,6,40,0.42), rgba(40,30,96,0.34))',
  well: 'inset 0px 0px 0px 1.5px rgba(190,180,255,0.16), inset 0px 3px 8px rgba(4,2,22,0.4)',
  barFill: 'linear-gradient(180deg, #372B78, #231A56)',
  bar: `${line}, 0px 12px 28px rgba(4,2,22,0.6)`,
  barInk: '#F6F4FF',
  scene: { sky: '#1B2130', far: '#2B3447', near: '#232A39' },
  hues: {
    key: lit('#1C2B78', '#2F55D8', '60,110,255'),
    gold: lit('#5C4320', '#A87A22', '255,180,40'),
    violet: lit('#3C2C80', '#6B4FD0', '140,110,255'),
    blue: lit('#1C2B78', '#2F55D8', '60,110,255'),
    teal: lit('#15414F', '#1E8A8C', '40,200,190'),
    red: lit('#5A2030', '#B8403C', '255,90,80'),
    pink: lit('#5A2258', '#B83E94', '255,95,200'),
  },
};

const plain = (color: string) => `linear-gradient(${color}, ${color})`;
const solid = (color: string, ink: string): Paint => ({ fill: plain(color), shadow: '0px 3px 10px rgba(0,0,0,0.1)', ink });

type Flat = Pick<Palette, 'dark' | 'ground' | 'sheet' | 'ink' | 'soft' | 'faint' | 'accent' | 'barInk' | 'scene'> & {
  rgb: string;
  card: string;
  button: string;
  hollow: string;
  /** The second colour, and the one that catches the eye. */
  second: string;
  pop: string;
  popInk: string;
  /** Colour and ink of the other surfaces. */
  tones: Record<'gold' | 'violet' | 'blue' | 'teal' | 'pink', [string, string]>;
};

/** Three colours only: 60% ground, 30% second, 10% that catches the eye. */
const threeColours = ({ rgb, card, button, hollow, second, pop, popInk, tones, ...rest }: Flat): Palette => ({
  ...rest,
  flat: true,
  fade: fadeTo(rgb),
  shade: 'rgba(0,0,0,0.5)',
  fill: pop,
  raisedFill: plain(card),
  raised: '0px 4px 14px rgba(0,0,0,0.07)',
  raisedSmallFill: plain(button),
  raisedSmall: '0px 2px 8px rgba(0,0,0,0.1)',
  wellFill: plain(hollow),
  well: 'none',
  barFill: plain(second),
  bar: '0px 8px 22px rgba(0,0,0,0.24)',
  hues: {
    key: solid(pop, popInk),
    red: solid(pop, popInk),
    ...(Object.fromEntries(Object.entries(tones).map(([k, [c, ink]]) => [k, solid(c, ink)])) as Record<keyof Flat['tones'], Paint>),
  },
});

const luma = threeColours({
  dark: false,
  ground: '#E3D8C5',
  rgb: '227,216,197',
  sheet: '#EDE4D4',
  ink: '#232B1B',
  soft: '#575E49',
  faint: '#928C79',
  accent: '#4B5A3C',
  card: '#EFE7D8',
  button: '#FBF7EF',
  hollow: '#D6CAB3',
  second: '#4B5A3C',
  barInk: '#F8F2E6',
  pop: '#FF8F3A',
  popInk: '#232B1B',
  tones: { blue: ['#4B5A3C', '#F8F2E6'], teal: ['#5F6F4D', '#FFFFFF'], violet: ['#323E28', '#F8F2E6'], gold: ['#FBF7EF', '#232B1B'], pink: ['#C9B797', '#232B1B'] },
  scene: { sky: '#2F3B27', far: '#4B5A3C', near: '#3C4A30' },
});

const vexa = threeColours({
  dark: true,
  ground: '#111A2B',
  rgb: '17,26,43',
  sheet: '#172136',
  ink: '#F2F5FA',
  soft: '#A9B3C1',
  faint: '#66728A',
  accent: '#3DFF8B',
  card: '#1B2640',
  button: '#2A3752',
  hollow: '#0B1220',
  second: '#9AA4B2',
  barInk: '#111A2B',
  pop: '#3DFF8B',
  popInk: '#0B1220',
  tones: { blue: ['#9AA4B2', '#111A2B'], teal: ['#C6CED9', '#111A2B'], violet: ['#3A4862', '#F2F5FA'], gold: ['#26324A', '#F2F5FA'], pink: ['#5F6B80', '#FFFFFF'] },
  scene: { sky: '#0B1220', far: '#212D45', near: '#19233A' },
});

const noor = threeColours({
  dark: true,
  ground: '#0F5B4A',
  rgb: '15,91,74',
  sheet: '#0D5142',
  ink: '#FBF5E8',
  soft: '#CBDACB',
  faint: '#82AD9E',
  accent: '#FFD60A',
  card: '#146754',
  button: '#217C67',
  hollow: '#0A4638',
  second: '#F3EAD8',
  barInk: '#0B4336',
  pop: '#FFD60A',
  popInk: '#0B4336',
  tones: { blue: ['#F3EAD8', '#0B4336'], teal: ['#DCE7D0', '#0B4336'], violet: ['#083B2F', '#FBF5E8'], gold: ['#217C67', '#FFFFFF'], pink: ['#CDBF95', '#0B4336'] },
  scene: { sky: '#08382D', far: '#17604F', near: '#0E4A3C' },
});

/** Pomegranate, its blossom, and pistachio. */
const rumman = threeColours({
  dark: true,
  ground: '#4E0F26',
  rgb: '78,15,38',
  sheet: '#450C21',
  ink: '#FFF1F0',
  soft: '#E9BFC6',
  faint: '#B27889',
  accent: '#C9F26B',
  card: '#611833',
  button: '#7E2847',
  hollow: '#390818',
  second: '#F6CDD0',
  barInk: '#4E0F26',
  pop: '#C9F26B',
  popInk: '#34101C',
  tones: { blue: ['#F6CDD0', '#4E0F26'], teal: ['#FBE6DF', '#4E0F26'], violet: ['#2E0613', '#FFF1F0'], gold: ['#8C2F50', '#FFFFFF'], pink: ['#E79AA8', '#3A0A1B'] },
  scene: { sky: '#2A0512', far: '#5F1A35', near: '#430D24' },
});

export const LOOKS = {
  glass: { name: 'زجاجي', palette: glass, colours: ['#120E30', '#6B4FD0', '#FFC256'] },
  luma: { name: 'بيج', palette: luma, colours: ['#E3D8C5', '#4B5A3C', '#FF8F3A'] },
  vexa: { name: 'فسفوري', palette: vexa, colours: ['#111A2B', '#9AA4B2', '#3DFF8B'] },
  noor: { name: 'زمردي', palette: noor, colours: ['#0F5B4A', '#F3EAD8', '#FFD60A'] },
  rumman: { name: 'رمان', palette: rumman, colours: ['#4E0F26', '#F6CDD0', '#C9F26B'] },
};
export type Look = keyof typeof LOOKS;

export const font = {
  light: 'Alexandria_300Light',
  regular: 'Alexandria_400Regular',
  medium: 'Alexandria_500Medium',
  bold: 'Alexandria_700Bold',
};

export const MAX_WIDTH = 480;
export const isWeb = Platform.OS === 'web';

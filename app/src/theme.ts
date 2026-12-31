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
  /** A light behind the top of the page, for the looks that have one. */
  glow?: string;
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
  /** What is late or urgent, when it is not the colour that catches the eye. */
  alert?: [string, string];
  glow?: string;
  /** Colour and ink of the other surfaces. */
  tones: Record<'gold' | 'violet' | 'blue' | 'teal' | 'pink', [string, string]>;
};

/** With a light behind the page, every surface gets a thin edge and the buttons shine. */
const edge = 'inset 0px 0px 0px 1px';

/** Three colours only: 60% ground, 30% second, 10% that catches the eye. */
const threeColours = ({ rgb, card, button, hollow, second, pop, popInk, alert = [pop, popInk], glow, tones, ...rest }: Flat): Palette => ({
  ...rest,
  flat: true,
  glow,
  fade: fadeTo(rgb),
  shade: 'rgba(0,0,0,0.5)',
  fill: pop,
  raisedFill: plain(card),
  raised: `${glow ? `${edge} ${rest.ink}1A, ` : ''}0px 4px 14px rgba(0,0,0,0.07)`,
  raisedSmallFill: plain(button),
  raisedSmall: `${glow ? `${edge} ${rest.ink}1F, ` : ''}0px 2px 8px rgba(0,0,0,0.1)`,
  wellFill: plain(hollow),
  well: glow ? `${edge} ${rest.ink}12` : 'none',
  barFill: plain(second),
  bar: `${glow ? `${edge} ${rest.ink}1F, ` : ''}0px 8px 22px rgba(0,0,0,0.24)`,
  hues: {
    key: glow ? { ...solid(pop, popInk), shadow: `0px 4px 18px ${pop}59` } : solid(pop, popInk),
    red: glow ? { ...solid(...alert), shadow: `0px 4px 18px ${alert[0]}4D` } : solid(...alert),
    ...(Object.fromEntries(Object.entries(tones).map(([k, [c, ink]]) => [k, glow ? { ...solid(c, ink), shadow: `${edge} ${rest.ink}1A, 0px 3px 10px rgba(0,0,0,0.1)` } : solid(c, ink)])) as Record<keyof Flat['tones'], Paint>),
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

/** Oat cream, espresso, terracotta and mocha mousse. */
const mocha = threeColours({
  dark: false,
  ground: '#F3ECE4',
  rgb: '243,236,228',
  sheet: '#FAF5EF',
  ink: '#2B211C',
  soft: '#6A594F',
  faint: '#A08F83',
  accent: '#AD4522',
  card: '#FBF7F2',
  button: '#FFFFFF',
  hollow: '#E6DBCF',
  second: '#FFFDFA',
  barInk: '#2B211C',
  pop: '#C0502A',
  popInk: '#FFFFFF',
  alert: ['#C0502A', '#FFFFFF'],
  glow: '#C9A48E',
  tones: { gold: ['#FFFFFF', '#2B211C'], violet: ['#5A443A', '#FFF7F0'], blue: ['#2B211C', '#F3ECE4'], teal: ['#A47864', '#1D130E'], pink: ['#E2C7B6', '#2B211C'] },
  scene: { sky: '#2B211C', far: '#4A382F', near: '#3A2C25' },
});

/** Lavender mist, midnight ink, electric violet and bubblegum. */
const lavender = threeColours({
  dark: false,
  ground: '#F2F0FA',
  rgb: '242,240,250',
  sheet: '#FAF9FF',
  ink: '#1B1830',
  soft: '#5C5778',
  faint: '#9A95B5',
  accent: '#6440F2',
  card: '#FBFAFF',
  button: '#FFFFFF',
  hollow: '#E3DFF3',
  second: '#FFFFFF',
  barInk: '#1B1830',
  pop: '#7B5CFF',
  popInk: '#FFFFFF',
  alert: ['#FF7EB3', '#1B1830'],
  glow: '#BCA9FF',
  tones: { gold: ['#FFFFFF', '#1B1830'], violet: ['#4A3F86', '#FFFFFF'], blue: ['#1B1830', '#F2F0FA'], teal: ['#D3C8FF', '#1B1830'], pink: ['#FFC4DC', '#1B1830'] },
  scene: { sky: '#1B1830', far: '#373159', near: '#292446' },
});

/** Carbon, moss shade, acid lime and aqua glow. */
const lime = threeColours({
  dark: true,
  ground: '#0A0C0A',
  rgb: '10,12,10',
  sheet: '#131815',
  ink: '#F1F7EF',
  soft: '#A3B1A7',
  faint: '#617067',
  accent: '#C8FF4D',
  card: '#141A17',
  button: '#26312B',
  hollow: '#101512',
  second: '#1C2420',
  barInk: '#F1F7EF',
  pop: '#C8FF4D',
  popInk: '#0A0C0A',
  alert: ['#C8FF4D', '#0A0C0A'],
  glow: '#0F6B57',
  tones: { gold: ['#1C2420', '#F1F7EF'], violet: ['#134B43', '#EAFBF6'], blue: ['#2DE2C4', '#0A0C0A'], teal: ['#33433B', '#F1F7EF'], pink: ['#4F6A3A', '#F6FFE6'] },
  scene: { sky: '#060807', far: '#1C2420', near: '#121815' },
});

/** Charcoal, smoke shade, molten amber and ember red. */
const amber = threeColours({
  dark: true,
  ground: '#0C0906',
  rgb: '12,9,6',
  sheet: '#18120C',
  ink: '#FFF5E8',
  soft: '#BFAE9B',
  faint: '#786858',
  accent: '#FFB23F',
  card: '#191209',
  button: '#33271A',
  hollow: '#140E08',
  second: '#231A12',
  barInk: '#FFF5E8',
  pop: '#FFB23F',
  popInk: '#1A0F04',
  alert: ['#FF5A36', '#1A0803'],
  glow: '#8A3E0E',
  tones: { gold: ['#231A12', '#FFF5E8'], violet: ['#5E2414', '#FFF0E8'], blue: ['#7A4A14', '#FFF5E8'], teal: ['#3F2F1E', '#FFF5E8'], pink: ['#A8431F', '#FFFFFF'] },
  scene: { sky: '#080502', far: '#2C2015', near: '#1B130C' },
});

/** Night violet, amethyst shade, ultra violet and orchid pink. */
const orchid = threeColours({
  dark: true,
  ground: '#0B0614',
  rgb: '11,6,20',
  sheet: '#170E26',
  ink: '#F8F0FF',
  soft: '#B6A6CB',
  faint: '#74638C',
  accent: '#E07FC0',
  card: '#160E25',
  button: '#2D1F47',
  hollow: '#110A1D',
  second: '#1E1430',
  barInk: '#F8F0FF',
  pop: '#E07FC0',
  popInk: '#1C0716',
  alert: ['#E07FC0', '#1C0716'],
  glow: '#5B1FB0',
  tones: { gold: ['#1E1430', '#F8F0FF'], violet: ['#4A2380', '#FFFFFF'], blue: ['#8F3DF5', '#FFFFFF'], teal: ['#35254F', '#F8F0FF'], pink: ['#7E3A72', '#FFFFFF'] },
  scene: { sky: '#070310', far: '#251A3B', near: '#170F26' },
});

export const LOOKS = {
  glass: { name: 'زجاجي', palette: glass, colours: ['#120E30', '#6B4FD0', '#FFC256'] },
  luma: { name: 'بيج', palette: luma, colours: ['#E3D8C5', '#4B5A3C', '#FF8F3A'] },
  vexa: { name: 'فسفوري', palette: vexa, colours: ['#111A2B', '#9AA4B2', '#3DFF8B'] },
  noor: { name: 'زمردي', palette: noor, colours: ['#0F5B4A', '#F3EAD8', '#FFD60A'] },
  rumman: { name: 'رمان', palette: rumman, colours: ['#4E0F26', '#F6CDD0', '#C9F26B'] },
  mocha: { name: 'موكا', palette: mocha, colours: ['#F3ECE4', '#2B211C', '#C0502A', '#A47864'] },
  lavender: { name: 'لافندر', palette: lavender, colours: ['#F2F0FA', '#1B1830', '#7B5CFF', '#FF7EB3'] },
  lime: { name: 'ليموني', palette: lime, colours: ['#0A0C0A', '#1C2420', '#C8FF4D', '#2DE2C4'] },
  amber: { name: 'عنبر', palette: amber, colours: ['#0C0906', '#231A12', '#FFB23F', '#FF5A36'] },
  orchid: { name: 'أوركيد', palette: orchid, colours: ['#0B0614', '#1E1430', '#9D4EFF', '#E07FC0'] },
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
